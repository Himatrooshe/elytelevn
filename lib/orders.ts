import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "../db";
import { customers, loginAttempts, orderEvents, orderItems, orders, productColors, products, variants } from "../db/schema";
import { UserError } from "./errors";
import { areas, nextStatuses, normalizePhone, orderStatuses, paymentMethods, paymentStatuses, releasesStock, sources, title, type OrderStatus, type PaymentStatus } from "./shared";

const money = z.number().int().min(0).max(10_000_000);
const text = (max: number) => z.string().trim().max(max);
export const phone = z.string().transform(normalizePhone).pipe(z.string().regex(/^\d{8,15}$/, "Enter a valid phone number."));

export const customerInput = z.object({
  name: text(100).min(1, "Enter the customer's name."),
  phone,
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
  address: text(500),
  notes: text(2000),
});

export const orderInput = z.object({
  name: text(100).min(1, "Enter the customer's name."),
  phone,
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]).default(""),
  address: text(500).min(1, "Enter a delivery address."),
  deliveryArea: z.enum(Object.keys(areas) as [keyof typeof areas]),
  paymentMethod: z.enum(Object.keys(paymentMethods) as [keyof typeof paymentMethods]),
  source: z.enum(Object.keys(sources) as [keyof typeof sources]),
  paymentRef: text(40).default(""),
  paymentFrom: text(20).default(""),
  deliveryFee: money,
  discount: money,
  notes: text(2000),
  items: z.array(z.object({ variantId: z.number().int(), quantity: z.number().int().min(1).max(1000) })).min(1, "Add at least one product.").max(50),
});
export type OrderInput = z.input<typeof orderInput>;

async function takeStock(tx: Tx, variantId: number, quantity: number, label: string) {
  const taken = await tx.update(variants).set({ stock: sql`${variants.stock} - ${quantity}` }).where(and(eq(variants.id, variantId), gte(variants.stock, quantity))).returning({ id: variants.id });
  if (!taken.length) throw new UserError(`Not enough stock for ${label}.`);
}

type CreateOptions = {
  expectedTotal?: number; // refuses the order if prices changed since the customer saw them
  keepSavedEmail?: boolean; // public orders must not replace an existing customer's email
  claim?: string; // a one-time key that stops the same checkout being saved twice
};

export async function createOrder(raw: unknown, options: CreateOptions = {}): Promise<number> {
  const input = orderInput.parse(raw);
  const quantities = new Map<number, number>();
  for (const item of input.items) quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);

  return db.transaction(async tx => {
    // Waits here if the same checkout is already being saved, then fails.
    if (options.claim && !(await tx.insert(loginAttempts).values({ key: options.claim, count: 0 }).onConflictDoNothing().returning({ key: loginAttempts.key })).length) throw new UserError("This order is already being placed.");
    // Prices come from the database, never from the browser.
    const found = await tx.select({ variant: variants, product: products, color: productColors.name }).from(variants)
      .innerJoin(products, eq(variants.productId, products.id)).innerJoin(productColors, eq(variants.colorId, productColors.id))
      .where(inArray(variants.id, [...quantities.keys()]));
    if (found.length !== quantities.size) throw new UserError("A selected product is no longer available. Reload the page.");
    const lines = [];
    // A fixed order of row locks prevents two orders from deadlocking.
    for (const { variant, product, color } of found.sort((a, b) => a.variant.id - b.variant.id)) {
      const quantity = quantities.get(variant.id)!;
      await takeStock(tx, variant.id, quantity, `${product.name} (${color}, ${variant.size})`);
      lines.push({ variantId: variant.id, productId: product.id, productName: product.name, color, size: variant.size, sku: variant.sku, unitPrice: variant.price ?? product.price, quantity });
    }
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const total = subtotal + input.deliveryFee - input.discount;
    if (total < 0) throw new UserError("The discount is larger than the order total.");
    if (options.expectedTotal !== undefined && options.expectedTotal !== total) throw new UserError("A price has changed. Check the new total and place the order again.");

    await tx.insert(customers).values({ name: input.name, phone: input.phone, email: input.email, address: input.address }).onConflictDoNothing({ target: customers.phone });
    // A newly entered email replaces the saved one, so the confirmation reaches the right inbox.
    if (input.email) await tx.update(customers).set({ email: input.email }).where(and(eq(customers.phone, input.phone), options.keepSavedEmail ? eq(customers.email, "") : undefined));
    const [customer] = await tx.select({ id: customers.id }).from(customers).where(eq(customers.phone, input.phone));
    const [order] = await tx.insert(orders).values({
      customerId: customer.id, shipName: input.name, shipPhone: input.phone, shipAddress: input.address, deliveryArea: input.deliveryArea,
      paymentMethod: input.paymentMethod, paymentRef: input.paymentRef, paymentFrom: input.paymentFrom, source: input.source, deliveryFee: input.deliveryFee, discount: input.discount, notes: input.notes, subtotal, total,
    }).returning({ id: orders.id });
    await tx.insert(orderItems).values(lines.map(line => ({ ...line, orderId: order.id })));
    await tx.insert(orderEvents).values({ orderId: order.id, message: input.source === "website" ? "Order placed on the website" : "Order created" });
    if (options.claim) await tx.update(loginAttempts).set({ count: order.id }).where(eq(loginAttempts.key, options.claim));
    return order.id;
  });
}

export async function changeStatus(orderId: number, rawStatus: unknown) {
  const status = z.enum(orderStatuses).parse(rawStatus) as OrderStatus;
  await db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) throw new UserError("This order no longer exists.");
    if (!nextStatuses[order.status].includes(status)) throw new UserError(`An order that is ${order.status} can't be changed to ${status}.`);
    const items = (await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId))).sort((a, b) => (a.variantId ?? 0) - (b.variantId ?? 0));
    if (releasesStock(status) !== releasesStock(order.status)) {
      for (const item of items) {
        if (releasesStock(status)) {
          if (item.variantId) await tx.update(variants).set({ stock: sql`${variants.stock} + ${item.quantity}` }).where(eq(variants.id, item.variantId));
        } else {
          if (!item.variantId) throw new UserError(`${item.productName} (${item.color}, ${item.size}) no longer exists, so this order can't be reopened.`);
          await takeStock(tx, item.variantId, item.quantity, `${item.productName} (${item.color}, ${item.size})`);
        }
      }
    }
    await tx.update(orders).set({ status }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({ orderId, message: `Status changed to ${title(status)}` });
  });
}

export async function changePayment(orderId: number, rawStatus: unknown) {
  const paymentStatus = z.enum(paymentStatuses).parse(rawStatus) as PaymentStatus;
  await db.transaction(async tx => {
    const updated = await tx.update(orders).set({ paymentStatus }).where(eq(orders.id, orderId)).returning({ id: orders.id });
    if (!updated.length) throw new UserError("This order no longer exists.");
    await tx.insert(orderEvents).values({ orderId, message: `Payment marked ${paymentStatus}` });
  });
}

export async function deleteOrder(orderId: number) {
  // Only cancelled orders can be removed; their stock has already been returned.
  const removed = await db.delete(orders).where(and(eq(orders.id, orderId), eq(orders.status, "cancelled"))).returning({ id: orders.id });
  if (!removed.length) throw new UserError("Cancel the order before deleting it.");
}

// Changes delivery details, money and items of an order that still holds stock. Stock moves by the difference only.
export async function editOrder(orderId: number, raw: unknown) {
  const input = orderInput.parse(raw);
  const wanted = new Map<number, number>();
  for (const item of input.items) wanted.set(item.variantId, (wanted.get(item.variantId) ?? 0) + item.quantity);

  await db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) throw new UserError("This order no longer exists.");
    if (releasesStock(order.status)) throw new UserError("A cancelled or returned order can't be edited. Reopen it first.");
    const existing = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    const had = new Map<number, typeof existing[number]>();
    // Lines whose product was deleted stay as they are.
    const fixed = existing.filter(i => { if (i.variantId) { had.set(i.variantId, i); return false; } return true; });

    const ids = [...new Set([...had.keys(), ...wanted.keys()])].sort((a, b) => a - b);
    const info = wanted.size ? await tx.select({ variant: variants, product: products, color: productColors.name }).from(variants)
      .innerJoin(products, eq(variants.productId, products.id)).innerJoin(productColors, eq(variants.colorId, productColors.id))
      .where(inArray(variants.id, [...wanted.keys()])) : [];
    for (const id of wanted.keys()) if (!info.some(i => i.variant.id === id)) throw new UserError("A selected product is no longer available. Reload the page.");

    for (const id of ids) {
      const before = had.get(id);
      const after = wanted.get(id) ?? 0;
      const delta = after - (before?.quantity ?? 0);
      const found = info.find(i => i.variant.id === id);
      const label = before ? `${before.productName} (${before.color}, ${before.size})` : `${found!.product.name} (${found!.color}, ${found!.variant.size})`;
      if (delta > 0) await takeStock(tx, id, delta, label);
      if (delta < 0) await tx.update(variants).set({ stock: sql`${variants.stock} + ${-delta}` }).where(eq(variants.id, id));
      if (before && after === 0) await tx.delete(orderItems).where(eq(orderItems.id, before.id));
      else if (before && delta !== 0) await tx.update(orderItems).set({ quantity: after }).where(eq(orderItems.id, before.id));
      else if (!before) await tx.insert(orderItems).values({ orderId, variantId: id, productId: found!.product.id, productName: found!.product.name, color: found!.color, size: found!.variant.size, sku: found!.variant.sku, unitPrice: found!.variant.price ?? found!.product.price, quantity: after });
    }
    const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    if (!lines.length && !fixed.length) throw new UserError("Add at least one product.");
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const total = subtotal + input.deliveryFee - input.discount;
    if (total < 0) throw new UserError("The discount is larger than the order total.");
    await tx.update(orders).set({
      shipName: input.name, shipPhone: input.phone, shipAddress: input.address, deliveryArea: input.deliveryArea, paymentMethod: input.paymentMethod,
      source: input.source, deliveryFee: input.deliveryFee, discount: input.discount, notes: input.notes, subtotal, total,
    }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({ orderId, message: "Order edited" });
  });
}

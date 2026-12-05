import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { loginAttempts, orders, productColors, products, variants } from "../db/schema";
import { UserError } from "./errors";
import { allow } from "./limit";
import { createOrder } from "./orders";
import { bundleDiscount } from "./bundles";
import { getLanding } from "./landing";
import { areas, feeFor, normalizePhone, orderNumber } from "./shared";

// Everything the public checkout accepts. Prices, fees and payment method are decided here, not by the browser.
export const checkoutInput = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80).refine(v => !/https?:|www\./i.test(v), "Enter your name."),
  phone: z.string().transform(normalizePhone).pipe(z.string().regex(/^01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number, like 01712345678.")),
  email: z.union([z.literal(""), z.email("Enter a valid email address, or leave it empty.")]),
  address: z.string().trim().min(10, "Enter your full delivery address.").max(500),
  deliveryArea: z.enum(Object.keys(areas) as [keyof typeof areas], "Choose a delivery area."),
  notes: z.string().trim().max(500),
  paymentMethod: z.enum(["cod", "bkash", "nagad"], "Choose how you want to pay.").default("cod"),
  paymentFrom: z.string().trim().max(20).default(""),
  paymentRef: z.string().trim().max(40).default(""),
  items: z.array(z.object({ slug: z.string().max(200), color: z.string().max(40), size: z.string().max(20), quantity: z.number().int().min(1).max(100) })).min(1, "Your cart is empty.").max(20),
  expectedTotal: z.number().int(),
  requestId: z.uuid(),
});
export type CheckoutInput = z.input<typeof checkoutInput>;
export type Placed = { id: number; number: string; total: number; email: string; repeat: boolean; method: "cod" | "bkash" | "nagad" };

async function placed(id: number, email: string, repeat: boolean): Promise<Placed> {
  const [order] = await db.select({ total: orders.total, method: orders.paymentMethod }).from(orders).where(eq(orders.id, id));
  if (!order) throw new UserError("This order could not be found. Please contact us.");
  return { id, number: orderNumber(id), total: order.total, email, repeat, method: order.method as Placed["method"] };
}

export async function placeCodOrder(raw: unknown, ip: string): Promise<Placed> {
  const input = checkoutInput.parse(raw);
  const key = `checkout:${input.requestId}`;
  // A double click or a retry after a lost connection returns the first order.
  const [before] = await db.select({ orderId: loginAttempts.count }).from(loginAttempts).where(eq(loginAttempts.key, key));
  if (before) return placed(before.orderId, input.email, true);

  const withinLimits = await allow(`order-ip:${ip}`, 15, 60) && await allow(`order-phone:${input.phone}`, 6, 60) && await allow("order-all", 100, 60);
  if (!withinLimits) throw new UserError("Too many orders in a short time. Please try again in an hour.");

  // Only published products can be ordered from the shop.
  const found = await db.select({ id: variants.id, slug: products.slug, name: products.name, color: productColors.name, size: variants.size, price: sql<number>`coalesce(${variants.price}, ${products.price})`.mapWith(Number) }).from(variants)
    .innerJoin(products, eq(variants.productId, products.id)).innerJoin(productColors, eq(variants.colorId, productColors.id))
    .where(and(eq(products.status, "active"), inArray(products.slug, input.items.map(i => i.slug))));
  const items = input.items.map(item => {
    const match = found.find(v => v.slug === item.slug && v.color === item.color && v.size === item.size);
    if (!match) throw new UserError("An item in your cart is no longer available. Reload the page and check your cart.");
    return { variantId: match.id, quantity: item.quantity, price: match.price };
  });
  const { store, bundles, payments } = await getLanding();
  if (input.items.some(i => i.quantity > store.maxPerItem)) throw new UserError(`You can order up to ${store.maxPerItem} of each item.`);
  // Paying in advance: the method must be switched on, and the customer must give the number and transaction ID they paid with.
  if (input.paymentMethod !== "cod") {
    if (!payments[input.paymentMethod].enabled) throw new UserError("That payment method is not available right now.");
    if (!/^01[3-9]\d{8}$/.test(normalizePhone(input.paymentFrom))) throw new UserError("Enter the number you sent the money from, like 01712345678.");
    if (!/^[A-Za-z0-9]{6,20}$/.test(input.paymentRef)) throw new UserError("Enter the transaction ID from your payment message. It has 6 to 20 letters and numbers.");
    const used = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.paymentMethod, input.paymentMethod), sql`upper(${orders.paymentRef}) = ${input.paymentRef.toUpperCase()}`)).limit(1);
    if (used.length) throw new UserError("That transaction ID was already used for another order. Check it and try again, or contact us.");
  }
  // Bundle prices are worked out here from the database, never trusted from the browser.
  const slugOf = (variantId: number) => found.find(v => v.id === variantId)!.slug;
  const saving = bundleDiscount(bundles.items.map(b => ({ title: b.title, slugs: b.slugs, price: b.price })), items.map(i => ({ slug: slugOf(i.variantId), price: i.price, quantity: i.quantity })));
  const deliveryFee = feeFor(store, input.deliveryArea, items.reduce((sum, i) => sum + i.price * i.quantity, 0) - saving.total);

  let id: number;
  try {
    id = await createOrder({
      name: input.name, phone: input.phone, email: input.email, address: input.address, deliveryArea: input.deliveryArea, notes: input.notes, items: items.map(({ variantId, quantity }) => ({ variantId, quantity })),
      paymentMethod: input.paymentMethod, paymentFrom: input.paymentMethod === "cod" ? "" : normalizePhone(input.paymentFrom), paymentRef: input.paymentMethod === "cod" ? "" : input.paymentRef.toUpperCase(), source: "website", deliveryFee, discount: saving.total,
    }, { expectedTotal: input.expectedTotal, keepSavedEmail: true, claim: key });
  } catch (error) {
    // Two identical requests at the same moment: the second one finds the first one's order.
    const [won] = await db.select({ orderId: loginAttempts.count }).from(loginAttempts).where(eq(loginAttempts.key, key));
    if (won) return placed(won.orderId, input.email, true);
    throw error;
  }
  await db.delete(loginAttempts).where(sql`${loginAttempts.key} like 'checkout:%' and ${loginAttempts.windowStart} < now() - interval '2 days'`);
  return placed(id, input.email, false);
}

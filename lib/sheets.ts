import { asc, eq } from "drizzle-orm";
import { db } from "../db";
import { customers, orderEvents, orderItems, orders } from "../db/schema";
import { areas, orderNumber, paymentMethods, sources, title } from "./shared";

// Sends orders and customers to the Google Apps Script in google-apps-script/Code.gs.
export const sheetsEnabled = () => Boolean(process.env.SHEETS_WEBHOOK_URL && process.env.SHEETS_WEBHOOK_SECRET);

type Result = { ok: boolean; emailed?: boolean; error?: string; emailError?: string; ownerEmailed?: boolean; ownerError?: string };

async function send(payload: object): Promise<Result> {
  try {
    const response = await fetch(process.env.SHEETS_WEBHOOK_URL!, {
      method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", signal: AbortSignal.timeout(40_000),
      body: JSON.stringify({ secret: process.env.SHEETS_WEBHOOK_SECRET, ...payload }),
    });
    const result = await response.json().catch(() => null) as Result | null;
    return result ?? { ok: false, error: `Unexpected reply (${response.status}). Check the web app URL and that access is set to Anyone.` };
  } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Request failed" }; }
}

export async function syncCustomer(id: number): Promise<Result | null> {
  if (!sheetsEnabled()) return null;
  const [customer] = await db.select().from(customers).where(eq(customers.id, id));
  if (!customer) return null;
  const result = await send({ customer });
  if (!result.ok) console.error("Google Sheet customer backup failed:", result.error);
  return result;
}

// Backs up one order and its customer. A failure never affects the order itself.
// "to" is the address typed at website checkout, which may differ from the saved one.
export async function syncOrder(id: number, { email = false, to = "" } = {}): Promise<Result | null> {
  if (!sheetsEnabled()) return null;
  const [row] = await db.select({ order: orders, customer: customers }).from(orders).innerJoin(customers, eq(orders.customerId, customers.id)).where(eq(orders.id, id));
  if (!row) return null;
  const { order, customer } = row;
  const address = to || customer.email;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id));
  const result = await send({
    sendEmail: email,
    customer,
    order: {
      number: orderNumber(order.id), createdAt: order.createdAt, status: title(order.status), paymentStatus: title(order.paymentStatus),
      // The transaction ID goes in the same text, so the existing sheet columns and emails need no change.
      paymentMethod: (paymentMethods[order.paymentMethod as keyof typeof paymentMethods] ?? order.paymentMethod) + (order.paymentRef ? ` (TrxID ${order.paymentRef}, from ${order.paymentFrom})` : ""),
      source: sources[order.source as keyof typeof sources] ?? order.source, area: areas[order.deliveryArea as keyof typeof areas] ?? order.deliveryArea,
      name: order.shipName, phone: order.shipPhone, address: order.shipAddress, email: address, notes: order.notes,
      subtotal: order.subtotal, deliveryFee: order.deliveryFee, discount: order.discount, total: order.total,
      items: items.map(i => ({ name: i.productName, color: i.color, size: i.size, quantity: i.quantity, price: i.unitPrice })),
    },
  });
  // Shown in the order's history so staff can see what happened.
  const notes: string[] = [];
  if (!result.ok) notes.push(`Google Sheet backup failed: ${result.error}`);
  else if (email) notes.push("Saved to Google Sheet", result.emailed ? `Confirmation email sent to ${address}` : result.emailError ? `Email failed: ${result.emailError}` : address ? "Confirmation email was already sent" : "No email address, so no email was sent");
  if (result.ok && email) notes.push(...result.ownerEmailed ? ["New order alert sent to the shop"] : result.ownerError ? [`Shop alert failed: ${result.ownerError}`] : []);
  if (notes.length) await db.insert(orderEvents).values(notes.map(message => ({ orderId: id, message: message.slice(0, 300) })));
  return result;
}

import { desc } from "drizzle-orm";
import { db } from "../../../../db";
import { customers, orders, products } from "../../../../db/schema";
import { getAdmin } from "../../../../lib/session";
import { areas, orderNumber, paymentMethods, sources } from "../../../../lib/shared";

// A cell starting with = + - @ would run as a formula in Excel, so it gets a leading apostrophe.
const cell = (value: unknown) => {
  let text = value instanceof Date ? value.toISOString() : String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const csv = (header: string[], rows: unknown[][]) => "﻿" + [header, ...rows].map(r => r.map(cell).join(",")).join("\r\n") + "\r\n";

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  if (!await getAdmin()) return new Response("Please sign in.", { status: 401 });
  const { kind } = await params;
  let body: string;
  if (kind === "orders") {
    const rows = await db.select().from(orders).orderBy(desc(orders.id));
    body = csv(["Order", "Date", "Status", "Payment status", "Payment", "Source", "Name", "Phone", "Address", "Area", "Subtotal", "Delivery", "Discount", "Total", "Notes"],
      rows.map(o => [orderNumber(o.id), o.createdAt, o.status, o.paymentStatus, paymentMethods[o.paymentMethod as keyof typeof paymentMethods] ?? o.paymentMethod, sources[o.source as keyof typeof sources] ?? o.source, o.shipName, o.shipPhone, o.shipAddress, areas[o.deliveryArea as keyof typeof areas] ?? o.deliveryArea, o.subtotal, o.deliveryFee, o.discount, o.total, o.notes]));
  } else if (kind === "customers") {
    const rows = await db.select().from(customers).orderBy(desc(customers.id));
    body = csv(["Name", "Phone", "Email", "Address", "Notes", "Added"], rows.map(c => [c.name, c.phone, c.email, c.address, c.notes, c.createdAt]));
  } else if (kind === "products") {
    const rows = await db.select().from(products).orderBy(desc(products.id));
    body = csv(["Name", "Category", "Status", "Price", "Compare at", "Fabric", "GSM"], rows.map(p => [p.name, p.category, p.status, p.price, p.compareAt, p.fabric, p.gsm]));
  } else return new Response("Not found", { status: 404 });
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="elyteelevn-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "private, no-store" } });
}

import { and, asc, eq, ne, or, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "../../../../../../db";
import { orderItems, orders, productColors, products, variants } from "../../../../../../db/schema";
import { parseId } from "../../../../../../lib/query";
import { getLanding } from "../../../../../../lib/landing";
import { requireAdmin } from "../../../../../../lib/session";
import { areas, orderNumber, releasesStock } from "../../../../../../lib/shared";
import { Heading } from "../../../../parts";
import { OrderForm } from "../../new/form";

export const metadata = { title: "Edit order" };

export default async function EditOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) notFound();
  if (releasesStock(order.status)) redirect(`/11/orders/${id}`);
  const lines = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  const held = new Map(lines.filter(l => l.variantId).map(l => [l.variantId!, l]));
  const rows = await db.select({ id: variants.id, productId: products.id, product: products.name, color: productColors.name, size: variants.size, stock: variants.stock, price: variants.price, base: products.price })
    .from(variants).innerJoin(products, eq(variants.productId, products.id)).innerJoin(productColors, eq(variants.colorId, productColors.id))
    .where(or(ne(products.status, "archived"), held.size ? inArray(variants.id, [...held.keys()]) : undefined)).orderBy(asc(products.name), asc(productColors.position), asc(variants.id));
  // Units already in this order are available to this order, and keep the price they were sold at.
  const options = rows.map(o => { const line = held.get(o.id); return { ...o, stock: o.stock + (line?.quantity ?? 0), price: line?.unitPrice ?? o.price ?? o.base }; });
  const start = { id, name: order.shipName, phone: order.shipPhone, address: order.shipAddress, area: order.deliveryArea as keyof typeof areas, fee: order.deliveryFee, discount: order.discount, method: order.paymentMethod, source: order.source, notes: order.notes, items: [...held.values()].map(l => ({ variantId: l.variantId!, quantity: l.quantity })) };
  return <><Heading name={`Edit order ${orderNumber(id)}`} back={[`/11/orders/${id}`, "Order"]}/><OrderForm fees={(await getLanding()).store} options={options} customers={[]} edit={start}/></>;
}

import { requireAdmin } from "../../../../../../lib/session";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "../../../../../../db";
import { orderItems, orders } from "../../../../../../db/schema";
import { parseId } from "../../../../../../lib/query";
import { date, orderNumber, paymentMethods, taka } from "../../../../../../lib/shared";
import { Heading } from "../../../../parts";
import { PrintButton } from "./print";

export const metadata = { title: "Invoice" };

export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id));
  const due = order.paymentStatus === "unpaid" ? order.total : 0;
  return <>
    <div className="no-print"><Heading name="Invoice" back={[`/11/orders/${id}`, orderNumber(id)]}><PrintButton/></Heading></div>
    <article className="invoice">
      <header><div><p className="brand">ELYTE ELEVN</p></div><div><h2>{orderNumber(id)}</h2><p>{date(order.createdAt)}</p></div></header>
      <p className="pre"><strong>Deliver to</strong><br/>{order.shipName}<br/>{order.shipPhone}<br/>{order.shipAddress}</p>
      <table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>{items.map(i => <tr key={i.id}><td>{i.productName}<br/><small>{i.color} / {i.size}</small></td><td>{i.quantity}</td><td>{taka(i.unitPrice)}</td><td>{taka(i.unitPrice * i.quantity)}</td></tr>)}</tbody></table>
      <dl className="totals"><dt>Subtotal</dt><dd>{taka(order.subtotal)}</dd><dt>Delivery</dt><dd>{taka(order.deliveryFee)}</dd><dt>Discount</dt><dd>− {taka(order.discount)}</dd><dt className="grand">Total</dt><dd className="grand">{taka(order.total)}</dd><dt className="grand">Amount due</dt><dd className="grand">{taka(due)}</dd></dl>
      <p>Payment: {paymentMethods[order.paymentMethod as keyof typeof paymentMethods]}</p>
    </article>
  </>;
}

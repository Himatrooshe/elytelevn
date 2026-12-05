import { requireAdmin } from "../../../../../lib/session";
import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "../../../../../db";
import { orderEvents, orderItems, orders } from "../../../../../db/schema";
import { parseId } from "../../../../../lib/query";
import { areas, dateTime, nextStatuses, orderNumber, paymentMethods, paymentStatuses, releasesStock, sources, taka, title } from "../../../../../lib/shared";
import { deleteOrderAction, orderNotesAction, paymentAction, statusAction } from "../../../actions";
import { Heading, Status } from "../../../parts";
import { ActionButton, ActionForm, Submit } from "../../../ui";

export const metadata = { title: "Order" };

const verbs = { pending: "Reopen order", confirmed: "Confirm order", packed: "Mark as packed", shipped: "Mark as shipped", delivered: "Mark as delivered", cancelled: "Cancel order", returned: "Mark as returned" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) notFound();
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.id)),
  ]);
  return <>
    <Heading name={`Order ${orderNumber(id)}`} back={["/11/orders", "Orders"]}><Status value={order.status}/>{!releasesStock(order.status) && <Link className="button secondary" href={`/11/orders/${id}/edit`}>Edit order</Link>}<Link className="button secondary" href={`/11/orders/${id}/invoice`}>Invoice</Link></Heading>
    <div className="columns">
      <div>
        <section className="card"><h2>Items</h2>
          <ul className="lines">{items.map(i => <li key={i.id}><span>{i.productId ? <Link className="strong" href={`/11/products/${i.productId}`}>{i.productName}</Link> : <strong>{i.productName}</strong>}<small>{i.color} / {i.size}{i.sku && ` · ${i.sku}`}</small></span><span>{i.quantity} × {taka(i.unitPrice)}</span><strong>{taka(i.quantity * i.unitPrice)}</strong></li>)}</ul>
          <dl className="totals"><dt>Subtotal</dt><dd>{taka(order.subtotal)}</dd><dt>Delivery</dt><dd>{taka(order.deliveryFee)}</dd><dt>Discount</dt><dd>− {taka(order.discount)}</dd><dt className="grand">Total</dt><dd className="grand">{taka(order.total)}</dd></dl>
        </section>
        <section className="card"><h2>Notes</h2><ActionForm action={orderNotesAction.bind(null, id)}><textarea name="notes" rows={3} defaultValue={order.notes} aria-label="Order notes"/><Submit className="button secondary">Save notes</Submit></ActionForm></section>
        <section className="card"><h2>History</h2><ul className="history">{events.map(e => <li key={e.id}><span>{e.message}</span><small>{dateTime(e.createdAt)}</small></li>)}</ul></section>
      </div>
      <div>
        <section className="card"><h2>Update status</h2>
          {!nextStatuses[order.status].length && <p className="muted">This order is closed.</p>}
          <div className="stack">{nextStatuses[order.status].map(s => <ActionButton key={`${order.status}-${s}`} action={statusAction.bind(null, id, s)} className={`button wide ${s === "cancelled" || s === "returned" ? "secondary" : ""}`} confirm={s === "cancelled" || s === "returned" ? `${verbs[s]}? Items go back into stock.` : undefined}>{verbs[s]}</ActionButton>)}
          {order.status === "cancelled" && <ActionButton action={deleteOrderAction.bind(null, id)} className="ghost danger-text" confirm="Delete this order permanently?">Delete order</ActionButton>}</div>
        </section>
        <section className="card soon"><h2>Courier <span className="pill">Coming soon</span></h2><p className="muted">Booking with Steadfast or Pathao from here is on the way.</p><button className="button secondary wide" disabled>Send to courier</button></section>
        <section className="card"><h2>Payment</h2><p>{paymentMethods[order.paymentMethod as keyof typeof paymentMethods]} · <Status value={order.paymentStatus}/></p>
          {order.paymentRef && <div className="pay-check"><p><span className="muted small">Transaction ID</span><br/><strong className="mono">{order.paymentRef}</strong></p>{order.paymentFrom && <p><span className="muted small">Sent from</span><br/><strong>{order.paymentFrom}</strong></p>}<p className="muted small">Open your {paymentMethods[order.paymentMethod as keyof typeof paymentMethods]} app, find this transaction, and check the amount is {taka(order.total)}. Then mark the order as paid.</p></div>}
          <div className="stack">{paymentStatuses.filter(s => s !== order.paymentStatus).map(s => <ActionButton key={`${order.paymentStatus}-${s}`} action={paymentAction.bind(null, id, s)} className="button secondary wide">Mark as {title(s).toLowerCase()}</ActionButton>)}</div>
        </section>
        <section className="card"><h2>Customer</h2>
          <p><Link className="strong" href={`/11/customers/${order.customerId}`}>{order.shipName}</Link><br/><a href={`tel:${order.shipPhone}`}>{order.shipPhone}</a></p>
          <p className="pre">{order.shipAddress}</p>
          <p className="muted small">{areas[order.deliveryArea as keyof typeof areas]} · from {sources[order.source as keyof typeof sources]} · {dateTime(order.createdAt)}</p>
        </section>
      </div>
    </div>
  </>;
}

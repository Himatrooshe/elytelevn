import { requireAdmin } from "../../../../../lib/session";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "../../../../../db";
import { customers, orders } from "../../../../../db/schema";
import { parseId } from "../../../../../lib/query";
import { date, orderNumber, taka } from "../../../../../lib/shared";
import { deleteCustomerAction } from "../../../actions";
import { Heading, Status } from "../../../parts";
import { ActionButton } from "../../../ui";
import { CustomerForm } from "../form";

export const metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const [customer] = await db.select().from(customers).where(eq(customers.id, id));
  if (!customer) notFound();
  const history = await db.select().from(orders).where(eq(orders.customerId, id)).orderBy(desc(orders.id));
  const delivered = history.filter(o => o.status === "delivered");
  return <>
    <Heading name={customer.name} back={["/11/customers", "Customers"]}><a className="button secondary" href={`tel:${customer.phone}`}>Call {customer.phone}</a></Heading>
    <div className="stats"><div><span>Orders</span><strong>{history.length}</strong></div><div><span>Delivered</span><strong>{delivered.length}</strong></div><div><span>Total spent</span><strong>{taka(delivered.reduce((s, o) => s + o.total, 0))}</strong></div><div><span>Customer since</span><strong>{date(customer.createdAt)}</strong></div></div>
    <div className="columns">
      <div><section className="card"><h2>Order history</h2>{!history.length ? <p className="muted">No orders yet.</p> : <ul className="lines">{history.map(o => <li key={o.id}><span><Link className="strong" href={`/11/orders/${o.id}`}>{orderNumber(o.id)}</Link><small>{date(o.createdAt)}</small></span><Status value={o.status}/><strong>{taka(o.total)}</strong></li>)}</ul>}</section></div>
      <div><CustomerForm id={id} values={customer}/>{!history.length && <ActionButton action={deleteCustomerAction.bind(null, id)} className="ghost danger-text" confirm="Delete this customer permanently?">Delete customer</ActionButton>}</div>
    </div>
  </>;
}

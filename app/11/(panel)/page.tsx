import { and, count, desc, eq, notInArray, sql, sum } from "drizzle-orm";
import Link from "next/link";
import { db } from "../../../db";
import { orderItems, orders, products, variants } from "../../../db/schema";
import { requireAdmin } from "../../../lib/session";
import { dateTime, orderNumber, taka } from "../../../lib/shared";
import { Heading, Status } from "../parts";

export const metadata = { title: "Dashboard" };

const dhaka = (column: unknown) => sql`(${column} at time zone 'Asia/Dhaka')`;

export default async function Dashboard() {
  await requireAdmin();
  const live = notInArray(orders.status, ["cancelled", "returned"]);
  const today = sql`${dhaka(orders.createdAt)}::date = ${dhaka(sql`now()`)}::date`;
  const month = sql`date_trunc('month', ${dhaka(orders.createdAt)}) = date_trunc('month', ${dhaka(sql`now()`)})`;
  const sums = (where: ReturnType<typeof sql>) => db.select({ orders: count(), sales: sql<number>`coalesce(sum(${orders.total}), 0)`.mapWith(Number) }).from(orders).where(and(live, where));
  const [[todayRow], [monthRow], waiting, lowStock, recent, best] = await Promise.all([
    sums(today), sums(month),
    db.select({ status: orders.status, n: count() }).from(orders).where(sql`${orders.status} in ('pending','confirmed','packed','shipped')`).groupBy(orders.status),
    db.select({ n: count() }).from(products).where(and(eq(products.status, "active"), sql`exists (select 1 from ${variants} where ${variants.productId} = ${products.id} and ${variants.stock} <= ${products.lowStockAt})`)),
    db.select().from(orders).orderBy(desc(orders.id)).limit(6),
    db.select({ name: orderItems.productName, units: sum(orderItems.quantity).mapWith(Number) }).from(orderItems).innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(live, sql`${orders.createdAt} > now() - interval '30 days'`)).groupBy(orderItems.productName).orderBy(desc(sum(orderItems.quantity))).limit(5),
  ]);
  const by = (s: string) => waiting.find(w => w.status === s)?.n ?? 0;
  return <>
    <Heading name="Dashboard"><Link className="button" href="/11/orders/new">+ New order</Link></Heading>
    <div className="stats">
      <div><span>Orders today</span><strong>{todayRow.orders}</strong><small className="muted"> {taka(todayRow.sales)}</small></div>
      <div><span>Orders this month</span><strong>{monthRow.orders}</strong><small className="muted"> {taka(monthRow.sales)}</small></div>
      <div><span>New, not confirmed</span><strong>{by("pending")}</strong></div>
      <div><span>Low-stock products</span><strong>{lowStock[0].n}</strong></div>
    </div>
    <div className="columns">
      <section className="card"><h2>Waiting to be handled</h2>
        <ul className="history">
          <li><Link href="/11/orders?status=pending">New orders</Link><strong>{by("pending")}</strong></li>
          <li><Link href="/11/orders?status=confirmed">Confirmed, to pack</Link><strong>{by("confirmed")}</strong></li>
          <li><Link href="/11/orders?status=packed">Packed, to ship</Link><strong>{by("packed")}</strong></li>
          <li><Link href="/11/orders?status=shipped">On the way</Link><strong>{by("shipped")}</strong></li>
        </ul>
        <Link className="ghost" href="/11/products?low=1">See low-stock products →</Link>
      </section>
      <section className="card"><h2>Best sellers, last 30 days</h2>
        {!best.length ? <p className="muted">No sales yet.</p> : <ul className="history">{best.map(b => <li key={b.name}><span>{b.name}</span><strong>{b.units} sold</strong></li>)}</ul>}
      </section>
    </div>
    <section className="card"><h2>Latest orders</h2>
      {!recent.length ? <p className="muted">No orders yet.</p> : <ul className="history">{recent.map(o => <li key={o.id}><span><Link className="strong" href={`/11/orders/${o.id}`}>{orderNumber(o.id)}</Link> · {o.shipName} <small className="muted">{dateTime(o.createdAt)}</small></span><span><Status value={o.status}/> <strong>{taka(o.total)}</strong></span></li>)}</ul>}
      <Link className="ghost" href="/11/orders">All orders →</Link>
    </section>
  </>;
}

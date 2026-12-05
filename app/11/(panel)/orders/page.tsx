import { requireAdmin } from "../../../../lib/session";
import { and, count, desc, eq, gte, ilike, inArray, or, sql, sum } from "drizzle-orm";
import Link from "next/link";
import { db } from "../../../../db";
import { orders } from "../../../../db/schema";
import { like, one, PAGE_SIZE, pageNumber, type Search as Params } from "../../../../lib/query";
import { dateTime, normalizePhone, orderNumber, orderStatuses, taka, title, type OrderStatus } from "../../../../lib/shared";
import { Heading, Pager, Search, Status } from "../../parts";

export const metadata = { title: "Orders" };

export default async function Orders({ searchParams }: { searchParams: Params }) {
  await requireAdmin();
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 100);
  const status = orderStatuses.find(s => s === one(params.status));
  const page = pageNumber(one(params.page));
  const number = /^(?:e11-)?(\d{4,9})$/i.exec(q);
  const phone = /^[+\d\s-]{4,}$/.test(q) ? normalizePhone(q) : "";
  const match = q ? or(ilike(orders.shipName, like(q)), phone ? ilike(orders.shipPhone, like(phone)) : undefined, number ? eq(orders.id, Number(number[1]) - 1000) : undefined) : undefined;
  // Midnight today in Bangladesh.
  const today = sql`date_trunc('day', now() at time zone 'Asia/Dhaka') at time zone 'Asia/Dhaka'`;

  const [list, counts, [todays], [unpaid]] = await Promise.all([
    db.select().from(orders).where(and(match, status ? eq(orders.status, status) : undefined)).orderBy(desc(orders.id)).limit(PAGE_SIZE + 1).offset((page - 1) * PAGE_SIZE),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ n: count() }).from(orders).where(gte(orders.createdAt, today)),
    db.select({ total: sum(orders.total) }).from(orders).where(and(eq(orders.paymentStatus, "unpaid"), inArray(orders.status, ["shipped", "delivered"]))),
  ]);
  const countOf = (s: OrderStatus) => counts.find(c => c.status === s)?.n ?? 0;
  const all = counts.reduce((total, c) => total + c.n, 0);

  return <>
    <Heading name="Orders"><a className="button secondary" href="/11/export/orders" download>Export CSV</a><Link className="button" href="/11/orders/new">+ New order</Link></Heading>
    <div className="stats">
      <div><span>New today</span><strong>{todays.n}</strong></div>
      <div><span>Waiting to confirm</span><strong>{countOf("pending")}</strong></div>
      <div><span>To pack or ship</span><strong>{countOf("confirmed") + countOf("packed")}</strong></div>
      <div><span>Cash to collect</span><strong>{taka(Number(unpaid.total ?? 0))}</strong></div>
    </div>
    <div className="tabs">{([undefined, ...orderStatuses] as const).map(s => <Link key={s ?? "all"} href={s ? `?status=${s}` : "?"} aria-current={status === s ? "page" : undefined}>{s ? title(s) : "All"} <span>{s ? countOf(s) : all}</span></Link>)}</div>
    <Search query={q} placeholder="Search name, phone or order number" hidden={{ status: status ?? "" }}/>
    {!list.length ? <div className="empty">No orders found.</div> : <table className="table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
      {list.slice(0, PAGE_SIZE).map(o => <tr key={o.id}>
        <td data-label="Order"><Link className="strong" href={`/11/orders/${o.id}`}>{orderNumber(o.id)}</Link></td>
        <td data-label="Customer">{o.shipName}<small>{o.shipPhone}</small></td>
        <td data-label="Date">{dateTime(o.createdAt)}</td>
        <td data-label="Total">{taka(o.total)}</td>
        <td data-label="Payment"><Status value={o.paymentStatus}/></td>
        <td data-label="Status"><Status value={o.status}/></td>
      </tr>)}</tbody></table>}
    <Pager page={page} more={list.length > PAGE_SIZE} params={{ q, status: status ?? "" }}/>
  </>;
}

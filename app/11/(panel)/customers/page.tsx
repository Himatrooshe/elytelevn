import { requireAdmin } from "../../../../lib/session";
import { count, desc, eq, ilike, or, sql } from "drizzle-orm";
import Link from "next/link";
import { db } from "../../../../db";
import { customers, orders } from "../../../../db/schema";
import { like, one, PAGE_SIZE, pageNumber, type Search as Params } from "../../../../lib/query";
import { date, normalizePhone, taka } from "../../../../lib/shared";
import { Heading, Pager, Search } from "../../parts";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Params }) {
  await requireAdmin();
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 100);
  const page = pageNumber(one(params.page));
  const phone = /^[+\d\s-]{4,}$/.test(q) ? normalizePhone(q) : "";
  const list = await db.select({ id: customers.id, name: customers.name, phone: customers.phone, address: customers.address, createdAt: customers.createdAt, orders: count(orders.id), spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} = 'delivered'), 0)`.mapWith(Number) })
    .from(customers).leftJoin(orders, eq(orders.customerId, customers.id))
    .where(q ? or(ilike(customers.name, like(q)), ilike(customers.email, like(q)), ilike(customers.address, like(q)), phone ? ilike(customers.phone, like(phone)) : undefined) : undefined)
    .groupBy(customers.id).orderBy(desc(customers.id)).limit(PAGE_SIZE + 1).offset((page - 1) * PAGE_SIZE);
  return <>
    <Heading name="Customers"><a className="button secondary" href="/11/export/customers" download>Export CSV</a><Link className="button" href="/11/customers/new">+ Add customer</Link></Heading>
    <Search query={q} placeholder="Search name, phone, email or address"/>
    {!list.length ? <div className="empty">No customers found.</div> : <table className="table"><thead><tr><th>Customer</th><th>Address</th><th>Orders</th><th>Spent (delivered)</th><th>Added</th></tr></thead><tbody>
      {list.slice(0, PAGE_SIZE).map(c => <tr key={c.id}>
        <td data-label="Customer"><Link className="strong" href={`/11/customers/${c.id}`}>{c.name}</Link><small>{c.phone}</small></td>
        <td data-label="Address">{c.address || "—"}</td><td data-label="Orders">{c.orders}</td><td data-label="Spent">{taka(c.spent)}</td><td data-label="Added">{date(c.createdAt)}</td>
      </tr>)}</tbody></table>}
    <Pager page={page} more={list.length > PAGE_SIZE} params={{ q }}/>
  </>;
}

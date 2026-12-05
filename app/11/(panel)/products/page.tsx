import { requireAdmin } from "../../../../lib/session";
/* eslint-disable @next/next/no-img-element */
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import Link from "next/link";
import { db } from "../../../../db";
import { productImages, products, uploads, variants } from "../../../../db/schema";
import { like, one, PAGE_SIZE, pageNumber, type Search as Params } from "../../../../lib/query";
import { imageUrl, isVideo, productStatuses, taka, title } from "../../../../lib/shared";
import { Heading, Pager, Search, Status } from "../../parts";

export const metadata = { title: "Products" };

export default async function Products({ searchParams }: { searchParams: Params }) {
  await requireAdmin();
  const params = await searchParams;
  const q = one(params.q).trim().slice(0, 100);
  const status = productStatuses.find(s => s === one(params.status));
  const low = one(params.low) === "1";
  const page = pageNumber(one(params.page));
  const lowStock = sql`exists (select 1 from ${variants} where ${variants.productId} = ${products.id} and ${variants.stock} <= ${products.lowStockAt})`;
  const list = await db.select().from(products)
    .where(and(q ? or(ilike(products.name, like(q)), ilike(products.category, like(q))) : undefined, status ? eq(products.status, status) : undefined, low ? lowStock : undefined))
    .orderBy(desc(products.id)).limit(PAGE_SIZE + 1).offset((page - 1) * PAGE_SIZE);
  const ids = list.map(p => p.id);
  const [stock, images] = ids.length ? await Promise.all([
    db.select().from(variants).where(inArray(variants.productId, ids)),
    db.select({ productId: productImages.productId, url: uploads.url }).from(productImages).innerJoin(uploads, eq(productImages.uploadId, uploads.id)).where(inArray(productImages.productId, ids)).orderBy(productImages.position),
  ]) : [[], []];
  return <>
    <Heading name="Products"><a className="button secondary" href="/11/export/products" download>Export CSV</a><Link className="button" href="/11/products/new">+ Add product</Link></Heading>
    <div className="tabs">{([undefined, ...productStatuses] as const).map(s => <Link key={s ?? "all"} href={s ? `?status=${s}` : "?"} aria-current={!low && status === s ? "page" : undefined}>{s ? title(s) : "All"}</Link>)}<Link href="?low=1" aria-current={low ? "page" : undefined}>Low stock</Link></div>
    <Search query={q} placeholder="Search product or category" hidden={{ status: status ?? "", low: low ? "1" : "" }}/>
    {!list.length ? <div className="empty">No products found.</div> : <table className="table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead><tbody>
      {list.slice(0, PAGE_SIZE).map(p => {
        const mine = stock.filter(v => v.productId === p.id);
        const lows = mine.filter(v => v.stock <= p.lowStockAt).length;
        const image = images.find(i => i.productId === p.id && !isVideo(i.url));
        return <tr key={p.id}>
          <td data-label="Product"><Link className="product-cell" href={`/11/products/${p.id}`}>{image ? <img src={imageUrl(image.url, 120)} alt="" width={44} height={56}/> : <i>No photo</i>}<strong>{p.name}</strong></Link></td>
          <td data-label="Category">{p.category}</td>
          <td data-label="Price">{taka(p.price)}{p.compareAt && <small><s>{taka(p.compareAt)}</s></small>}</td>
          <td data-label="Stock">{mine.reduce((s, v) => s + v.stock, 0)} pcs{lows > 0 && <small className="warn">{lows} low or out</small>}</td>
          <td data-label="Status"><Status value={p.status}/></td>
        </tr>;
      })}</tbody></table>}
    <Pager page={page} more={list.length > PAGE_SIZE} params={{ q, status: status ?? "", low: low ? "1" : "" }}/>
  </>;
}

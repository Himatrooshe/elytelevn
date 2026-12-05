import { asc, eq } from "drizzle-orm";
import { db } from "../../../../db";
import { products } from "../../../../db/schema";
import { getLanding } from "../../../../lib/landing";
import { requireAdmin } from "../../../../lib/session";
import { Heading } from "../../parts";
import { BuildForm } from "./form";

export const metadata = { title: "Build your fit" };

export default async function Bundles() {
  await requireAdmin();
  const [{ build }, list] = await Promise.all([getLanding(), db.select({ slug: products.slug, name: products.name }).from(products).where(eq(products.status, "active")).orderBy(asc(products.name))]);
  return <>
    <Heading name="Build your fit"><a className="button secondary" href="/build" target="_blank">View page</a></Heading>
    <p className="muted">The “Build your fit” page. Edit its text and choose the products shown on it. Only the products you tick appear.</p>
    <BuildForm initial={build} products={list}/>
  </>;
}

import { asc, eq } from "drizzle-orm";
import { db } from "../../../../db";
import { products } from "../../../../db/schema";
import { getLanding } from "../../../../lib/landing";
import { requireAdmin } from "../../../../lib/session";
import { Heading } from "../../parts";
import { BundlesForm } from "./form";

export const metadata = { title: "Bundles" };

export default async function Bundles() {
  await requireAdmin();
  const [{ bundles }, list] = await Promise.all([getLanding(), db.select({ slug: products.slug, name: products.name, price: products.price }).from(products).where(eq(products.status, "active")).orderBy(asc(products.name))]);
  return <>
    <Heading name="Bundles"><a className="button secondary" href="/bundles" target="_blank">View page</a></Heading>
    <p className="muted">Ready-made sets with a special price, shown on the Bundles page. The “Build your fit” page is separate and has its own tab.</p>
    <BundlesForm initial={bundles} products={list}/>
  </>;
}

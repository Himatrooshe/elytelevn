import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { products } from "../db/schema";
import { getLanding } from "../lib/landing";
import { siteUrl } from "../lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const list = await db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "active"));
  const { founders, bundles, policies } = await getLanding();
  return [
    ...["", "/shop", "/build", "/about", ...policies.items.map(i => `/policies/${i.slug}`), ...(bundles.items.length ? ["/bundles"] : []), ...(founders.people.length ? ["/founders"] : []), "/help"].map(path => ({ url: `${siteUrl}${path}` })),
    ...list.map(p => ({ url: `${siteUrl}/product/${p.slug}`, lastModified: p.updatedAt })),
  ];
}

import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { products } from "../db/schema";
import { siteUrl } from "../lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const list = await db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "active"));
  return [
    ...["", "/shop", "/build", "/about", "/help"].map(path => ({ url: `${siteUrl}${path}` })),
    ...list.map(p => ({ url: `${siteUrl}/product/${p.slug}`, lastModified: p.updatedAt })),
  ];
}

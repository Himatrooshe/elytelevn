import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { products } from "../db/schema";
import { getLanding } from "../lib/landing";
import { siteUrl } from "../lib/site";
import { getCatalog } from "./(shop)/catalog-server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const list = await db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "active"));
  const [{ founders, bundles, policies }, catalog] = await Promise.all([getLanding(), getCatalog()]);
  // Product photos are listed too, so they can show up in Google Images.
  const photos = new Map(catalog.map(p => [p.slug, p.images.slice(0, 10).map(src => src.startsWith("http") ? src : `${siteUrl}${src}`)]));
  return [
    ...["", "/shop", "/build", "/about", ...policies.items.map(i => `/policies/${i.slug}`), ...(bundles.items.length ? ["/bundles"] : []), ...(founders.people.length ? ["/founders"] : []), "/help"].map(path => ({ url: `${siteUrl}${path}`, ...(path === "" ? { images: [`${siteUrl}/images/elyteelevn-campaign.png`] } : {}) })),
    ...list.map(p => ({ url: `${siteUrl}/product/${p.slug}`, lastModified: p.updatedAt, images: photos.get(p.slug) ?? [] })),
  ];
}

import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { db } from "../../db";
import { isVideo } from "../../lib/shared";
import { productColors, productImages, products, uploads, variants } from "../../db/schema";
import type { Product } from "./catalog";
import { samePhoto } from "./unique-photos";

// Only published products, and only the fields customers may see.
export const getCatalog = cache(async (): Promise<Product[]> => {
  const list = await db.select().from(products).where(eq(products.status, "active")).orderBy(desc(products.id));
  if (!list.length) return [];
  const ids = list.map(p => p.id);
  const [colors, stock, photos] = await Promise.all([
    db.select().from(productColors).where(inArray(productColors.productId, ids)).orderBy(asc(productColors.position)),
    db.select().from(variants).where(inArray(variants.productId, ids)),
    db.select({ productId: productImages.productId, colorId: productImages.colorId, url: uploads.url }).from(productImages)
      .innerJoin(uploads, eq(productImages.uploadId, uploads.id)).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.position)),
  ]);
  const once = await samePhoto(photos.filter(i => !isVideo(i.url)).map(i => i.url));
  // "once" also removes a photo uploaded twice to the same product.
  return list.map(p => {
    const mine = colors.filter(c => c.productId === p.id);
    const media = photos.filter(i => i.productId === p.id);
    const images = media.filter(i => !isVideo(i.url));
    const videos = media.filter(i => isVideo(i.url));
    const rows = p.sizes.map(size => ({ size, values: p.sizeChart.columns.map((_, i) => p.sizeChart.rows[size]?.[i] ?? "") }));
    return {
      slug: p.slug, name: p.name, category: p.category, price: p.price, compareAt: p.compareAt, description: p.description, fabric: p.fabric, gsm: p.gsm, fitNotes: p.fitNotes, labels: p.labels, sizes: p.sizes,
      images: once(images.map(i => i.url)),
      videos: videos.map(i => i.url),
      colors: mine.map(c => ({ name: c.name, hex: c.hex, images: once(images.filter(i => i.colorId === c.id || i.colorId === null).map(i => i.url)), videos: videos.filter(i => i.colorId === c.id || i.colorId === null).map(i => i.url) })),
      variants: mine.flatMap(c => p.sizes.flatMap(size => stock.filter(v => v.productId === p.id && v.colorId === c.id && v.size === size).map(v => ({ color: c.name, size, price: v.price ?? p.price, soldOut: v.stock < 1 })))),
      chart: rows.some(r => r.values.some(Boolean)) ? { columns: p.sizeChart.columns, rows } : null,
    };
  });
});

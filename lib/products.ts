import { and, eq, inArray, ne, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { orderItems, productColors, productImages, products, uploads, variants } from "../db/schema";
import { productStatuses, SAVE_LABEL } from "./shared";
import { removeImage } from "./storage";
import { UserError } from "./errors";
import { rememberCategory } from "./categories";

const money = z.number().int().min(0).max(10_000_000);
const text = (max: number) => z.string().trim().max(max);

export const productInput = z.object({
  name: text(120).min(1, "Enter a product name."),
  category: text(60).min(1, "Enter a category."),
  description: text(4000),
  price: money.min(1, "Enter a price."),
  compareAt: money.nullable(),
  status: z.enum(productStatuses),
  fabric: text(120),
  gsm: z.number().int().min(0).max(2000).nullable(),
  fitNotes: text(1000),
  labels: z.array(text(30)).max(10),
  lowStockAt: z.number().int().min(0).max(1000),
  sizes: z.array(text(20).min(1)).min(1, "Add at least one size.").max(20),
  sizeChart: z.object({ columns: z.array(text(30)).max(8), rows: z.record(z.string(), z.array(text(30)).max(8)) }),
  colors: z.array(z.object({ id: z.number().int().optional(), key: z.string(), name: text(40).min(1, "Every color needs a name."), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) })).min(1, "Add at least one color.").max(20),
  variants: z.array(z.object({ colorKey: z.string(), size: z.string(), stock: z.number().int().min(0, "Stock cannot be negative.").max(100000), loadedStock: z.number().int().nullable(), sku: text(40), price: money.nullable() })).max(400),
  images: z.array(z.object({ uploadId: z.number().int(), colorKey: z.string().nullable() })).max(30),
}).superRefine((p, ctx) => {
  const unique = (list: string[]) => new Set(list.map(v => v.toLowerCase())).size === list.length;
  if (!unique(p.sizes)) ctx.addIssue({ code: "custom", message: "Each size must be listed once." });
  if (!unique(p.colors.map(c => c.name))) ctx.addIssue({ code: "custom", message: "Each color name must be different." });
  if (p.compareAt !== null && p.compareAt <= p.price) ctx.addIssue({ code: "custom", message: "The original price must be higher than the selling price." });
  if (p.labels.includes(SAVE_LABEL) && p.compareAt === null) ctx.addIssue({ code: "custom", message: "The “Save money” label needs an original price higher than the selling price." });
});
export type ProductInput = z.input<typeof productInput>;

const slugify = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "product";

export async function saveProduct(id: number | null, raw: unknown): Promise<number> {
  const input = productInput.parse(raw);
  const removed: { fileId: string; provider: "imagekit" | "local" }[] = [];

  const productId = await db.transaction(async tx => {
    const base = slugify(input.name);
    let slug = base;
    for (let n = 2; (await tx.select({ id: products.id }).from(products).where(and(eq(products.slug, slug), id ? ne(products.id, id) : undefined))).length; n++) slug = `${base}-${n}`;
    await rememberCategory(tx, input.category);
    const { colors, variants: rows, images, ...fields } = input;
    const values = { ...fields, slug, updatedAt: new Date() };
    let pid: number;
    if (id) {
      const updated = await tx.update(products).set(values).where(eq(products.id, id)).returning({ id: products.id });
      if (!updated.length) throw new UserError("This product no longer exists.");
      pid = id;
    } else pid = (await tx.insert(products).values(values).returning({ id: products.id }))[0].id;

    // Colors keep their ids so their variants and photos stay linked.
    const colorIds = new Map<string, number>();
    for (const [position, color] of colors.entries()) {
      const data = { name: color.name, hex: color.hex, position };
      if (color.id) {
        const updated = await tx.update(productColors).set(data).where(and(eq(productColors.id, color.id), eq(productColors.productId, pid))).returning({ id: productColors.id });
        if (!updated.length) throw new UserError("A color changed elsewhere. Reload the page and try again.");
        colorIds.set(color.key, color.id);
      } else colorIds.set(color.key, (await tx.insert(productColors).values({ ...data, productId: pid }).returning({ id: productColors.id }))[0].id);
    }
    await tx.delete(productColors).where(and(eq(productColors.productId, pid), notInArray(productColors.id, [...colorIds.values()])));

    const existing = await tx.select().from(variants).where(eq(variants.productId, pid)).for("update");
    const keep: number[] = [];
    for (const row of rows) {
      const colorId = colorIds.get(row.colorKey);
      if (!colorId || !input.sizes.includes(row.size)) continue;
      const found = existing.find(v => v.colorId === colorId && v.size === row.size);
      if (found) {
        // Do not overwrite stock that an order changed while this form was open.
        const stockEdited = row.loadedStock === null || row.stock !== row.loadedStock;
        if (stockEdited && row.loadedStock !== null && found.stock !== row.loadedStock) throw new UserError("Stock changed while you were editing (probably a new order). Reload the page and try again.");
        await tx.update(variants).set({ sku: row.sku, price: row.price, ...(stockEdited ? { stock: row.stock } : {}) }).where(eq(variants.id, found.id));
        keep.push(found.id);
      } else keep.push((await tx.insert(variants).values({ productId: pid, colorId, size: row.size, stock: row.stock, sku: row.sku, price: row.price }).returning({ id: variants.id }))[0].id);
    }
    await tx.delete(variants).where(and(eq(variants.productId, pid), keep.length ? notInArray(variants.id, keep) : undefined));

    const before = await tx.select({ uploadId: productImages.uploadId }).from(productImages).where(eq(productImages.productId, pid));
    await tx.delete(productImages).where(eq(productImages.productId, pid));
    const wanted = images.map(i => i.uploadId);
    if (wanted.length) {
      const valid = await tx.select({ id: uploads.id }).from(uploads).where(inArray(uploads.id, wanted));
      if (valid.length !== new Set(wanted).size) throw new UserError("A photo is missing. Upload it again.");
      await tx.insert(productImages).values(images.map((image, position) => ({ productId: pid, uploadId: image.uploadId, colorId: image.colorKey ? colorIds.get(image.colorKey) ?? null : null, position })));
    }
    const dropped = before.map(b => b.uploadId).filter(u => !wanted.includes(u));
    if (dropped.length) removed.push(...await tx.delete(uploads).where(and(inArray(uploads.id, dropped), sql`not exists (select 1 from ${productImages} where ${productImages.uploadId} = ${uploads.id})`)).returning({ fileId: uploads.fileId, provider: uploads.provider }));
    return pid;
  });

  await Promise.all(removed.map(removeImage));
  return productId;
}

export async function deleteProduct(id: number) {
  const removed = await db.transaction(async tx => {
    const [used] = await tx.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.productId, id)).limit(1);
    if (used) throw new UserError("This product is on an order, so it can't be deleted. Set its status to Archived instead.");
    const images = await tx.select({ uploadId: productImages.uploadId }).from(productImages).where(eq(productImages.productId, id));
    await tx.delete(products).where(eq(products.id, id));
    return images.length ? tx.delete(uploads).where(inArray(uploads.id, images.map(i => i.uploadId))).returning({ fileId: uploads.fileId, provider: uploads.provider }) : [];
  });
  await Promise.all(removed.map(removeImage));
}

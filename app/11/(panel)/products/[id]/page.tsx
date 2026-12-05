import { listLabels } from "../../../../../lib/labels";
import { listCategories } from "../../../../../lib/categories";
import { requireAdmin } from "../../../../../lib/session";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "../../../../../db";
import { productColors, productImages, products, uploads, variants } from "../../../../../db/schema";
import { one, parseId, type Search } from "../../../../../lib/query";
import { deleteProductAction } from "../../../actions";
import { imageKitFree, SERVER_UPLOAD_MB } from "../../../../../lib/shared";
import { canUploadDirect } from "../../../../../lib/storage";
import { Heading, Status } from "../../../parts";
import { ActionButton } from "../../../ui";
import type { Draft } from "../draft";
import { ProductForm } from "../form";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const saved = one((await searchParams).saved);
  const [product] = await db.select().from(products).where(eq(products.id, id));
  if (!product) notFound();
  const [colors, rows, images, categories] = await Promise.all([
    db.select().from(productColors).where(eq(productColors.productId, id)).orderBy(asc(productColors.position)),
    db.select().from(variants).where(eq(variants.productId, id)),
    db.select({ uploadId: uploads.id, url: uploads.url, colorId: productImages.colorId }).from(productImages).innerJoin(uploads, eq(productImages.uploadId, uploads.id)).where(eq(productImages.productId, id)).orderBy(asc(productImages.position)),
    listCategories(),
  ]);
  const key = (colorId: number) => `c${colorId}`;
  const text = (value: number | null) => value === null ? "" : String(value);
  const initial: Draft = {
    name: product.name, category: product.category, description: product.description, price: String(product.price), compareAt: text(product.compareAt), status: product.status,
    fabric: product.fabric, gsm: text(product.gsm), fitNotes: product.fitNotes, labels: product.labels, lowStockAt: String(product.lowStockAt), sizes: product.sizes, sizeChart: product.sizeChart,
    colors: colors.map(c => ({ id: c.id, key: key(c.id), name: c.name, hex: c.hex })),
    variants: Object.fromEntries(rows.map(v => [`${key(v.colorId)}|${v.size}`, { stock: String(v.stock), loadedStock: v.stock, sku: v.sku, price: text(v.price) }])),
    images: images.map(i => ({ uploadId: i.uploadId, url: i.url, colorKey: i.colorId ? key(i.colorId) : null })),
  };
  // Stock can change when orders are placed, so the form is rebuilt whenever it does.
  const version = `${product.updatedAt.getTime()}-${rows.map(v => `${v.id}:${v.stock}`).join(",")}-${saved}`;
  return <>
    <Heading name={product.name} back={["/11/products", "Products"]}><Status value={product.status}/></Heading>
    {saved && <p className="notice ok" role="status">Product saved.</p>}
    <ProductForm direct={canUploadDirect()} videoMb={canUploadDirect() ? imageKitFree.videoMb : SERVER_UPLOAD_MB} key={version} id={id} initial={initial} categories={categories.map(c => c.name)} labels={(await listLabels()).map(l => l.name)}/>
    <ActionButton action={deleteProductAction.bind(null, id)} className="ghost danger-text" confirm="Delete this product and its photos permanently?">Delete product</ActionButton>
  </>;
}

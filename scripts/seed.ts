import { access, readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { db, pool } from "../db";
import { productImages, products, uploads } from "../db/schema";
import { createOrder } from "../lib/orders";
import { saveProduct } from "../lib/products";
import { imageType, storeImage } from "../lib/storage";

// Names, prices and fabric come from the @elyteelevn Instagram captions.
// Sizes and stock are samples: correct them in the admin panel.
const catalog = [
  { name: "Grey Melange Baggy Sweatpant", description: "Grey melange unisex baggy sweatpant. 320 GSM cotton fleece fabric. Baggy straight cut, relaxed fit.", category: "Sweatpants", price: 899, gsm: 320, fabric: "Cotton fleece", fit: "Baggy straight cut, relaxed fit. Unisex.", color: ["Grey melange", "#b9b9bb"], photo: "grey-sweatpant" },
  { name: "Black Baggy Sweatpant", description: "Unisex baggy sweatpant. 300 GSM cotton fleece fabric. Baggy straight cut fit.", category: "Sweatpants", price: 899, gsm: 300, fabric: "Cotton fleece", fit: "Baggy straight cut. Unisex.", color: ["Black", "#111111"], photo: "black-sweatpant" },
  { name: "Grey Melange Sweatshirt", description: "Grey melange sweatshirt. 320 GSM cotton fleece. Semi baggy fit.", category: "Sweatshirts", price: 999, gsm: 320, fabric: "Cotton fleece", fit: "Semi baggy fit.", color: ["Grey melange", "#c8c7c3"], photo: "grey-sweatshirt" },
  { name: "Chicago Cropped Hoodie", description: "Chicago cropped hoodie. 280 GSM cotton CVC fabric. Baggy cropped fit.", category: "Hoodies", price: 999, gsm: 280, fabric: "Cotton CVC", fit: "Baggy cropped fit.", color: ["Black", "#111111"], photo: "chicago-hoodie" },
];
const sizes = ["M", "L", "XL"];

async function photo(name: string) {
  const file = `seed/photos/${name}.jpg`;
  try { await access(file); } catch { return null; }
  const data = await readFile(file);
  const type = imageType(data);
  if (!type) return null;
  const [row] = await db.insert(uploads).values(await storeImage(data, type)).returning({ id: uploads.id });
  return row.id;
}

async function main() {
  if ((await db.select({ id: products.id }).from(products).limit(1)).length) {
    // Re-running adds any photos that were saved to seed/photos afterwards.
    for (const item of catalog) {
      const [product] = await db.select().from(products).where(eq(products.name, item.name));
      if (!product || (await db.select().from(productImages).where(eq(productImages.productId, product.id))).length) continue;
      const uploadId = await photo(item.photo);
      if (uploadId) { await db.insert(productImages).values({ productId: product.id, uploadId }); console.log(`Added photo: ${item.name}`); }
    }
    console.log("Products already exist, so no sample data was added.");
    return;
  }
  for (const item of catalog) {
    const uploadId = await photo(item.photo);
    await saveProduct(null, {
      name: item.name, category: item.category, description: item.description, price: item.price, compareAt: null, status: "active",
      fabric: item.fabric, gsm: item.gsm, fitNotes: item.fit, labels: ["Winter drop"], lowStockAt: 3, sizes, sizeChart: { columns: [], rows: {} },
      colors: [{ key: "c", name: item.color[0], hex: item.color[1] }],
      variants: sizes.map((size, i) => ({ colorKey: "c", size, stock: [8, 10, 3][i], loadedStock: null, sku: "", price: null })),
      images: uploadId ? [{ uploadId, colorKey: "c" }] : [],
    });
    console.log(`Added ${item.name}${uploadId ? "" : " (no photo yet)"}`);
  }
  const all = await db.query.variants.findMany();
  const base = { paymentMethod: "cod" as const, source: "instagram" as const, discount: 0, notes: "Sample order. Cancel and delete before launch." };
  await createOrder({ ...base, name: "Sample Customer A", phone: "01000000001", address: "Sample address, Dhanmondi, Dhaka", deliveryArea: "dhaka", deliveryFee: 70, items: [{ variantId: all[0].id, quantity: 1 }] });
  await createOrder({ ...base, name: "Sample Customer B", phone: "01000000002", address: "Sample address, Chattogram", deliveryArea: "outside", deliveryFee: 130, items: [{ variantId: all[6].id, quantity: 1 }, { variantId: all[9].id, quantity: 1 }] });
  console.log("Added 2 sample orders.");
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => pool.end());

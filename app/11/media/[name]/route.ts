import { and, eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../../../../db";
import { productImages, products, uploads } from "../../../../db/schema";
import { getAdmin } from "../../../../lib/session";
import { UPLOAD_DIR } from "../../../../lib/storage";

// Serves photos stored on this computer. Anyone may see photos of published products; the rest need a login.
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[0-9a-f]{32}\.(jpg|png|webp)$/.exec(name);
  if (!match) return new Response("Not found", { status: 404 });
  const [published] = await db.select({ id: uploads.id }).from(uploads)
    .innerJoin(productImages, eq(productImages.uploadId, uploads.id)).innerJoin(products, eq(productImages.productId, products.id))
    .where(and(eq(uploads.fileId, name), eq(products.status, "active"))).limit(1);
  if (!published && !await getAdmin()) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(data), { headers: { "Content-Type": `image/${match[1] === "jpg" ? "jpeg" : match[1]}`, "Cache-Control": published ? "public, max-age=3600" : "private, no-store" } });
  } catch { return new Response("Not found", { status: 404 }); }
}

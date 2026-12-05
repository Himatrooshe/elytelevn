import { and, eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../../../../db";
import { productImages, products, uploads } from "../../../../db/schema";
import { getLanding } from "../../../../lib/landing";
import { getAdmin } from "../../../../lib/session";
import { UPLOAD_DIR } from "../../../../lib/storage";

// Serves photos stored on this computer. Anyone may see photos of published products; the rest need a login.
export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[0-9a-f]{32}\.(jpg|png|webp|mp4|webm)$/.exec(name);
  if (!match) return new Response("Not found", { status: 404 });
  const [published] = await db.select({ id: uploads.id }).from(uploads)
    .innerJoin(productImages, eq(productImages.uploadId, uploads.id)).innerJoin(products, eq(productImages.productId, products.id))
    .where(and(eq(uploads.fileId, name), eq(products.status, "active"))).limit(1);
  // The landing page photo is public too.
  const onLanding = !published && JSON.stringify(await getLanding()).includes(`/${name}"`);
  if (!published && !onLanding && !await getAdmin()) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(path.join(UPLOAD_DIR, name));
    const kind = match[1] === "mp4" || match[1] === "webm" ? "video" : "image";
    const headers: Record<string, string> = { "Content-Type": `${kind}/${match[1] === "jpg" ? "jpeg" : match[1]}`, "Cache-Control": published || onLanding ? "public, max-age=3600" : "private, no-store", "Accept-Ranges": "bytes" };
    // Safari only plays a video when it can ask for parts of the file.
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
    const start = Number(range?.[1]);
    const end = Math.min(Number(range?.[2] || data.length - 1), data.length - 1);
    if (range && start <= end) return new Response(new Uint8Array(data.subarray(start, end + 1)), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}` } });
    return new Response(new Uint8Array(data), { headers });
  } catch { return new Response("Not found", { status: 404 }); }
}

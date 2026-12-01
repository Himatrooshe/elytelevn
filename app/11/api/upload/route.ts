import { db } from "../../../../db";
import { uploads } from "../../../../db/schema";
import { getAdmin } from "../../../../lib/session";
import { imageType, MAX_BYTES, storeImage } from "../../../../lib/storage";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!await getAdmin()) return fail("Please sign in again.", 401);
  // Reject uploads started by another website.
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return fail("Request blocked.", 403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 10_000) return fail("Photos must be under 4 MB.", 413);
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return fail("No photo received.", 400);
  if (file.size > MAX_BYTES) return fail("Photos must be under 4 MB.", 413);
  const data = Buffer.from(await file.arrayBuffer());
  const type = imageType(data);
  if (!type) return fail("Use a JPG, PNG or WebP photo.", 415);
  try {
    const [row] = await db.insert(uploads).values(await storeImage(data, type)).returning({ id: uploads.id, url: uploads.url });
    return Response.json({ uploadId: row.id, url: row.url });
  } catch (error) {
    console.error(error);
    return fail("The photo could not be stored. Check the ImageKit key.", 502);
  }
}

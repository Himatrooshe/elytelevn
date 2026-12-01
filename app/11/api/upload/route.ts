import { db } from "../../../../db";
import { uploads } from "../../../../db/schema";
import { getAdmin } from "../../../../lib/session";
import { SERVER_UPLOAD_MB } from "../../../../lib/shared";
import { imageType, MAX_BYTES, storeImage, videoType } from "../../../../lib/storage";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!await getAdmin()) return fail("Please sign in again.", 401);
  // Reject uploads started by another website.
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return fail("Request blocked.", 403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 10_000) return fail(`Files must be under ${SERVER_UPLOAD_MB} MB.`, 413);
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return fail("No file received.", 400);
  if (file.size > MAX_BYTES) return fail(`Files must be under ${SERVER_UPLOAD_MB} MB.`, 413);
  const data = Buffer.from(await file.arrayBuffer());
  const type = imageType(data) ?? videoType(data);
  if (!type) return fail("Use a JPG, PNG or WebP photo, or an MP4 or WebM video.", 415);
  try {
    const [row] = await db.insert(uploads).values(await storeImage(data, type)).returning({ id: uploads.id, url: uploads.url });
    return Response.json({ uploadId: row.id, url: row.url });
  } catch (error) {
    console.error(error);
    return fail("The file could not be stored. Check the ImageKit key.", 502);
  }
}

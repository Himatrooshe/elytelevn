import { eq } from "drizzle-orm";
import { db } from "../../../../../db";
import { uploads } from "../../../../../db/schema";
import { getAdmin } from "../../../../../lib/session";
import { canUploadDirect, findUploadedVideo, uploadPermit } from "../../../../../lib/storage";

const fail = (error: string, status: number) => Response.json({ error }, { status });

// Permission for the browser to upload one video straight to ImageKit.
export async function GET() {
  if (!await getAdmin()) return fail("Please sign in again.", 401);
  if (!canUploadDirect()) return fail("Large video uploads are not set up.", 400);
  return Response.json(uploadPermit(), { headers: { "Cache-Control": "no-store" } });
}

// Records a finished upload so it can be attached to a product.
export async function POST(request: Request) {
  if (!await getAdmin()) return fail("Please sign in again.", 401);
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return fail("Request blocked.", 403);
  const fileId = (await request.json().catch(() => null))?.fileId;
  if (typeof fileId !== "string" || !/^[a-zA-Z0-9]{1,64}$/.test(fileId)) return fail("No video received.", 400);
  try {
    const fields = { uploadId: uploads.id, url: uploads.url };
    const [existing] = await db.select(fields).from(uploads).where(eq(uploads.fileId, fileId));
    if (existing) return Response.json(existing);
    const file = await findUploadedVideo(fileId);
    if (!file) return fail("Use an MP4 or WebM video.", 415);
    const [row] = await db.insert(uploads).values(file).returning(fields);
    return Response.json(row);
  } catch (error) {
    console.error(error);
    return fail("The video could not be saved. Please try again.", 502);
  }
}

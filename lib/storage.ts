import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), ".uploads");
export const MAX_BYTES = 4 * 1024 * 1024;

// Trust the file's first bytes, not the name or type the browser sends.
export function imageType(data: Buffer) {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

const auth = () => `Basic ${Buffer.from(`${process.env.IMAGEKIT_PRIVATE_KEY}:`).toString("base64")}`;

export async function storeImage(data: Buffer, extension: string) {
  const name = `${randomBytes(16).toString("hex")}.${extension}`;
  if (process.env.IMAGEKIT_PRIVATE_KEY) {
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(data)]), name);
    form.set("fileName", name);
    form.set("folder", "/products");
    const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", { method: "POST", headers: { Authorization: auth() }, body: form });
    if (!response.ok) throw new Error(`ImageKit upload failed (${response.status}). Check IMAGEKIT_PRIVATE_KEY.`);
    const result = await response.json() as { url: string; fileId: string };
    return { url: result.url, fileId: result.fileId, provider: "imagekit" as const };
  }
  // A hosted deployment has no permanent disk.
  if (process.env.VERCEL) throw new Error("Set IMAGEKIT_PRIVATE_KEY to upload photos.");
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), data);
  return { url: `/11/media/${name}`, fileId: name, provider: "local" as const };
}

export async function removeImage(file: { fileId: string; provider: "imagekit" | "local" }) {
  try {
    if (file.provider === "local") await unlink(path.join(UPLOAD_DIR, path.basename(file.fileId)));
    else await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(file.fileId)}`, { method: "DELETE", headers: { Authorization: auth() } });
  } catch (error) { console.error("Could not delete image", file.fileId, error); }
}

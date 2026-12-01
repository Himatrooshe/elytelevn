import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { isVideo, SERVER_UPLOAD_MB } from "./shared";

export const UPLOAD_DIR = path.join(process.cwd(), ".uploads");
export const MAX_BYTES = SERVER_UPLOAD_MB * 1024 * 1024;

// Trust the file's first bytes, not the name or type the browser sends.
export function imageType(data: Buffer) {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export function videoType(data: Buffer) {
  // MP4 files name their format after "ftyp". Other formats (HEIC photos, MOV) use the same header.
  if (data.toString("ascii", 4, 8) === "ftyp" && /^(isom|iso[2-9]|mp4[12]|avc1|M4V |dash|MSNV)$/.test(data.toString("ascii", 8, 12))) return "mp4";
  if (data.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return "webm";
  return null;
}

// Large videos go from the browser straight to ImageKit, which needs both keys.
export const canUploadDirect = () => Boolean(process.env.IMAGEKIT_PRIVATE_KEY && process.env.IMAGEKIT_PUBLIC_KEY);

// A one-time permit for one browser upload. The private key stays on the server.
export function uploadPermit() {
  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 600;
  const signature = createHmac("sha1", process.env.IMAGEKIT_PRIVATE_KEY!).update(token + expire).digest("hex");
  return { token, expire, signature, publicKey: process.env.IMAGEKIT_PUBLIC_KEY!, folder: "/products" };
}

// Ask ImageKit what was really uploaded instead of trusting the browser.
export async function findUploadedVideo(fileId: string) {
  const response = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}/details`, { headers: { Authorization: auth() } });
  if (!response.ok) return null;
  const file = await response.json() as { fileId: string; url: string; filePath: string; mime?: string };
  if (!file.filePath.startsWith("/products/") || !["video/mp4", "video/webm"].includes(file.mime ?? "") || !isVideo(file.url)) return null;
  return { url: file.url.split("?")[0], fileId: file.fileId, provider: "imagekit" as const };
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
  if (process.env.VERCEL) throw new Error("Set IMAGEKIT_PRIVATE_KEY to upload photos and videos.");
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

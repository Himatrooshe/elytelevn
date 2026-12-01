import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "../../lib/storage";

// The same photo uploaded twice gets two different addresses, so photos are compared by their content.
const known = new Map<string, string>();

async function fingerprint(url: string) {
  const cached = known.get(url);
  if (cached) return cached;
  try {
    let key: string | null;
    if (url.startsWith("/11/media/")) key = createHash("sha256").update(await readFile(path.join(UPLOAD_DIR, path.basename(url)))).digest("hex");
    // The image host gives identical files the same ETag.
    else key = (await fetch(url, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(3000) })).headers.get("etag");
    if (!key) return url;
    known.set(url, key);
    return key;
  } catch { return url; } // If it can't be checked, treat it as its own photo.
}

// Returns a function that swaps every copy of a photo for the first address it was seen at.
export async function samePhoto(urls: string[]) {
  const keys = await Promise.all(urls.map(fingerprint));
  const first = new Map<string, string>();
  const swap = new Map(urls.map((url, i) => { if (!first.has(keys[i])) first.set(keys[i], url); return [url, first.get(keys[i])!]; }));
  return (list: string[]) => [...new Set(list.map(url => swap.get(url) ?? url))];
}

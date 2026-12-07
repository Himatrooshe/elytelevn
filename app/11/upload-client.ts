"use client";

// Phone photos are shrunk in the browser so uploads stay fast and within free limits.
export async function shrink(file: File, max = 1600) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`${file.name}: this file can't be read. Use a JPG, PNG or WebP photo.`); });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  // A cut-out photo (see-through background) stays see-through. Other photos are saved as small JPGs.
  const probe = document.createElement("canvas"); probe.width = probe.height = 64;
  const small = probe.getContext("2d", { willReadFrequently: true })!;
  small.drawImage(canvas, 0, 0, 64, 64);
  const cutout = file.type !== "image/jpeg" && small.getImageData(0, 0, 64, 64).data.some((v, i) => i % 4 === 3 && v < 250);
  if (!cutout) {
    const flat = document.createElement("canvas"); flat.width = canvas.width; flat.height = canvas.height;
    const paint = flat.getContext("2d")!;
    paint.fillStyle = "#fff"; paint.fillRect(0, 0, flat.width, flat.height); paint.drawImage(canvas, 0, 0);
    return new Promise<Blob>((resolve, reject) => flat.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not process the photo.")), "image/jpeg", 0.85));
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not process the photo.")), "image/webp", 0.92));
}

export async function reply(response: Response) {
  const result = await response.json().catch(() => ({ error: "Upload failed. Please try again." }));
  if (!response.ok) throw new Error(result.error ?? result.message ?? "Upload failed. Please try again.");
  return result;
}

export async function sendToServer(file: Blob, name: string): Promise<{ uploadId: number; url: string }> {
  const body = new FormData();
  body.set("file", file, name);
  return reply(await fetch("/11/api/upload", { method: "POST", body }));
}


// Sends a video from the browser straight to ImageKit, so it can be larger than our server allows.
export async function sendToImageKit(file: File): Promise<{ uploadId: number; url: string }> {
  const permit = await reply(await fetch("/11/api/upload/direct"));
  const body = new FormData();
  for (const [key, value] of Object.entries(permit)) body.set(key, String(value));
  body.set("file", file);
  body.set("fileName", file.name);
  const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", { method: "POST", body });
  const uploaded = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`ImageKit: ${uploaded.message ?? "upload failed. Please try again."}`);
  return reply(await fetch("/11/api/upload/direct", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId: uploaded.fileId }) }));
}

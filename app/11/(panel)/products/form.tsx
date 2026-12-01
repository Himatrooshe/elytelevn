"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState, useTransition } from "react";
import type { SizeChart } from "../../../../db/schema";
import type { Draft } from "./draft";
import { imageKitFree, imageUrl, isVideo, productLabels, productStatuses, title, videoUrl } from "../../../../lib/shared";
import { saveProductAction, type State } from "../../actions";
import { Notice } from "../../ui";

type Variant = Draft["variants"][string];
const presets = ["XS", "S", "M", "L", "XL", "XXL", "28", "30", "32", "34", "36", "Free size"];
const emptyVariant: Variant = { stock: "0", loadedStock: null, sku: "", price: "" };
const number = (value: string) => value.trim() === "" ? null : Number(value);
const newKey = () => `new-${Math.random().toString(36).slice(2)}`;

// Phone photos are shrunk in the browser so uploads stay fast and within free limits.
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`${file.name}: this file can't be read. Use a JPG, PNG or WebP photo.`); });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not process the photo.")), "image/jpeg", 0.85));
}

async function reply(response: Response) {
  const result = await response.json().catch(() => ({ error: "Upload failed. Please try again." }));
  if (!response.ok) throw new Error(result.error ?? result.message ?? "Upload failed. Please try again.");
  return result;
}

async function sendToServer(file: Blob, name: string): Promise<{ uploadId: number; url: string }> {
  const body = new FormData();
  body.set("file", file, name);
  return reply(await fetch("/11/api/upload", { method: "POST", body }));
}

async function sendToImageKit(file: File): Promise<{ uploadId: number; url: string }> {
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

export function ProductForm({ id, initial, categories, videoMb, direct }: { id: number | null; initial: Draft; categories: string[]; videoMb: number; direct: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [size, setSize] = useState("");
  const [state, setState] = useState<State>({});
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const [dirty, setDirty] = useState(false);

  const change = (patch: Partial<Draft>) => { setDirty(true); setDraft(d => ({ ...d, ...patch })); };
  const field = (name: "name" | "category" | "description" | "price" | "compareAt" | "fabric" | "gsm" | "fitNotes" | "lowStockAt") => ({ value: draft[name], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change({ [name]: e.target.value }) });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const addSizes = (value: string) => {
    const added = value.split(",").map(s => s.trim()).filter(s => s && !draft.sizes.some(x => x.toLowerCase() === s.toLowerCase()));
    if (added.length) change({ sizes: [...draft.sizes, ...added] });
    setSize("");
  };
  const variant = (colorKey: string, s: string) => draft.variants[`${colorKey}|${s}`] ?? emptyVariant;
  const setVariant = (colorKey: string, s: string, patch: Partial<Variant>) => { setDirty(true); setDraft(d => ({ ...d, variants: { ...d.variants, [`${colorKey}|${s}`]: { ...(d.variants[`${colorKey}|${s}`] ?? emptyVariant), ...patch } } })); };
  const setColor = (key: string, patch: Partial<Draft["colors"][number]>) => change({ colors: draft.colors.map(c => c.key === key ? { ...c, ...patch } : c) });
  const columns = draft.sizeChart.columns;
  const setChart = (sizeChart: SizeChart) => change({ sizeChart });

  const upload = async (files: FileList, colorKey: string | null) => {
    setUploading(true); setState({});
    try {
      for (const file of Array.from(files)) {
        const video = file.type.startsWith("video/");
        if (video && !["video/mp4", "video/webm"].includes(file.type)) throw new Error(`${file.name}: use an MP4 or WebM video.`);
        if (video && file.size > videoMb * 1024 * 1024) throw new Error(`${file.name}: videos must be under ${videoMb} MB.`);
        const result = !video ? await sendToServer(await shrink(file), "photo.jpg") : direct ? await sendToImageKit(file) : await sendToServer(file, file.name);
        setDirty(true);
        setDraft(d => ({ ...d, images: [...d.images, { uploadId: result.uploadId, url: result.url, colorKey }] }));
      }
    } catch (error) { setState({ error: error instanceof Error ? error.message : "Upload failed." }); }
    setUploading(false);
  };
  const coverId = draft.images.find(i => !isVideo(i.url))?.uploadId;
  const makeCover = (uploadId: number) => change({ images: [...draft.images].sort((a, b) => Number(b.uploadId === uploadId) - Number(a.uploadId === uploadId)) });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      ...draft, price: number(draft.price) ?? 0, compareAt: number(draft.compareAt), gsm: number(draft.gsm), lowStockAt: number(draft.lowStockAt) ?? 0,
      sizeChart: { columns, rows: Object.fromEntries(draft.sizes.map(s => [s, columns.map((_, i) => draft.sizeChart.rows[s]?.[i] ?? "")])) },
      variants: draft.colors.flatMap(c => draft.sizes.map(s => { const v = variant(c.key, s); return { colorKey: c.key, size: s, stock: number(v.stock) ?? 0, loadedStock: v.loadedStock, sku: v.sku, price: number(v.price) }; })),
      images: draft.images.map(({ uploadId, colorKey }) => ({ uploadId, colorKey: draft.colors.some(c => c.key === colorKey) ? colorKey : null })),
    };
    setDirty(false);
    start(async () => { const result = await saveProductAction(id, input); if (result?.error) { setState(result); setDirty(true); } });
  };

  return <form onSubmit={submit} className="columns">
    <div>
      <section className="card"><h2>Basics</h2>
        <label>Product name<input required maxLength={120} {...field("name")}/></label>
        <label>Description<textarea rows={4} maxLength={4000} {...field("description")}/></label>
        <div className="fields">
          <label>Category<input required list="categories" placeholder="Hoodies" {...field("category")}/></label>
          <label>Fabric<input placeholder="Cotton fleece" {...field("fabric")}/></label>
          <label>GSM<input type="number" min="0" step="1" {...field("gsm")}/></label>
        </div>
        <datalist id="categories">{categories.map(c => <option key={c} value={c}/>)}</datalist>
        <label>Fit notes<textarea rows={2} placeholder="Baggy straight cut" {...field("fitNotes")}/></label>
      </section>

      <section className="card"><h2>Colors</h2>
        <ul className="colors">{draft.colors.map(c => <li key={c.key}>
          <input type="color" value={c.hex} onChange={e => setColor(c.key, { hex: e.target.value })} aria-label={`Swatch for ${c.name || "new color"}`}/>
          <input required value={c.name} placeholder="Color name" aria-label="Color name" onChange={e => setColor(c.key, { name: e.target.value })}/>
          <button type="button" className="ghost" disabled={draft.colors.length === 1} onClick={() => change({ colors: draft.colors.filter(x => x.key !== c.key) })}>Remove</button>
        </li>)}</ul>
        <button type="button" className="button secondary" onClick={() => change({ colors: [...draft.colors, { key: newKey(), name: "", hex: "#888888" }] })}>+ Add color</button>
      </section>

      <section className="card"><h2>Sizes</h2>
        <div className="chips">{[...new Set([...presets, ...draft.sizes])].map(s => <button type="button" key={s} aria-pressed={draft.sizes.includes(s)} onClick={() => change({ sizes: draft.sizes.includes(s) ? draft.sizes.filter(x => x !== s) : [...draft.sizes, s] })}>{s}</button>)}</div>
        <div className="inline"><input value={size} onChange={e => setSize(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSizes(size); } }} placeholder="Other size, e.g. 3XL" aria-label="Other size"/><button type="button" className="button secondary" onClick={() => addSizes(size)}>Add size</button></div>
      </section>

      <section className="card"><h2>Stock</h2>
        {!draft.sizes.length ? <p className="muted">Choose sizes first.</p> : <div className="scroll"><table className="grid-table"><thead><tr><th>Color / size</th><th>Stock</th><th>Product code (SKU)</th><th>Special price (Tk)</th></tr></thead><tbody>
          {draft.colors.flatMap(c => draft.sizes.map(s => { const v = variant(c.key, s); const label = `${c.name || "New color"} / ${s}`; return <tr key={`${c.key}|${s}`}>
            <th><i style={{ background: c.hex }}/>{label}</th>
            <td><input type="number" min="0" step="1" value={v.stock} aria-label={`Stock for ${label}`} onChange={e => setVariant(c.key, s, { stock: e.target.value })}/></td>
            <td><input value={v.sku} maxLength={40} aria-label={`SKU for ${label}`} onChange={e => setVariant(c.key, s, { sku: e.target.value })}/></td>
            <td><input type="number" min="0" step="1" value={v.price} placeholder="Same" aria-label={`Price for ${label}`} onChange={e => setVariant(c.key, s, { price: e.target.value })}/></td>
          </tr>; }))}
        </tbody></table></div>}
      </section>

      <section className="card"><h2>Measurement chart</h2>
        {!draft.sizes.length ? <p className="muted">Choose sizes first.</p> : <><div className="scroll"><table className="grid-table"><thead><tr><th>Size</th>{columns.map((name, i) => <th key={i}><div className="inline"><input value={name} aria-label={`Measurement ${i + 1} name`} onChange={e => setChart({ ...draft.sizeChart, columns: columns.map((c, j) => j === i ? e.target.value : c) })}/><button type="button" className="ghost" aria-label={`Remove ${name}`} onClick={() => setChart({ columns: columns.filter((_, j) => j !== i), rows: Object.fromEntries(Object.entries(draft.sizeChart.rows).map(([k, row]) => [k, row.filter((_, j) => j !== i)])) })}>×</button></div></th>)}</tr></thead><tbody>
          {draft.sizes.map(s => <tr key={s}><th>{s}</th>{columns.map((name, i) => <td key={i}><input value={draft.sizeChart.rows[s]?.[i] ?? ""} aria-label={`${name} for size ${s}`} onChange={e => setChart({ columns, rows: { ...draft.sizeChart.rows, [s]: columns.map((_, j) => j === i ? e.target.value : draft.sizeChart.rows[s]?.[j] ?? "") } })}/></td>)}</tr>)}
        </tbody></table></div><button type="button" className="button secondary" disabled={columns.length >= 8} onClick={() => setChart({ ...draft.sizeChart, columns: [...columns, "Waist (in)"] })}>+ Add measurement</button></>}
      </section>
    </div>

    <div>
      <section className="card"><h2>Publish</h2>
        <label>Status<select value={draft.status} onChange={e => change({ status: e.target.value as Draft["status"] })}>{productStatuses.map(s => <option key={s} value={s}>{title(s)}</option>)}</select></label>
        <Notice state={state}/>
        <button className="button wide" disabled={pending || uploading}>{pending ? "Saving…" : id ? "Save changes" : "Add product"}</button>
        {dirty && <p className="muted small">You have unsaved changes.</p>}
      </section>
      <section className="card"><h2>Price</h2>
        <label>Selling price (Tk)<input type="number" required min="1" step="1" {...field("price")}/></label>
        <label>Original price, if discounted (Tk)<input type="number" min="1" step="1" {...field("compareAt")}/></label>
        <label>Warn when stock is at or below<input type="number" min="0" step="1" {...field("lowStockAt")}/></label>
      </section>
      <section className="card"><h2>Photos and videos</h2>
        <ul className="photos">{draft.images.map((image, i) => <li key={image.uploadId}>
          {isVideo(image.url) ? <video src={videoUrl(image.url)} aria-label={`Product video ${i + 1}`} controls muted playsInline preload="metadata"/> : <img src={imageUrl(image.url, 400)} alt={`Product photo ${i + 1}`}/>}
          <select value={image.colorKey ?? ""} aria-label="Color shown in this file" onChange={e => change({ images: draft.images.map(x => x.uploadId === image.uploadId ? { ...x, colorKey: e.target.value || null } : x) })}><option value="">All colors</option>{draft.colors.map(c => <option key={c.key} value={c.key}>{c.name || "New color"}</option>)}</select>
          <div>{isVideo(image.url) ? <span className="muted small">Video</span> : image.uploadId === coverId ? <span className="muted small">Cover</span> : <button type="button" className="ghost" onClick={() => makeCover(image.uploadId)}>Make cover</button>}<button type="button" className="ghost danger-text" onClick={() => change({ images: draft.images.filter(x => x.uploadId !== image.uploadId) })}>Remove</button></div>
        </li>)}</ul>
        <label className="upload">{uploading ? "Uploading…" : "+ Upload photos or videos"}<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple disabled={uploading} onChange={e => { if (e.target.files?.length) void upload(e.target.files, draft.colors.length === 1 ? draft.colors[0].key : null); e.target.value = ""; }}/></label>
        <p className="muted small">JPG, PNG or WebP photos (resized automatically). MP4 or WebM videos up to {videoMb} MB. Changes apply when you save.</p>
        <p className="muted small">ImageKit free plan: {imageKitFree.photoMb} MB per photo, {imageKitFree.videoMb} MB per video, {imageKitFree.storageGb} GB storage, {imageKitFree.bandwidthGb} GB bandwidth and {imageKitFree.videoUnits} video processing units a month.</p>
        {!direct && <p className="muted small">To upload videos up to {imageKitFree.videoMb} MB, add IMAGEKIT_PUBLIC_KEY to the hosting settings.</p>}
      </section>
      <section className="card"><h2>Labels</h2><div className="chips">{productLabels.map(l => <button type="button" key={l} aria-pressed={draft.labels.includes(l)} onClick={() => change({ labels: draft.labels.includes(l) ? draft.labels.filter(x => x !== l) : [...draft.labels, l] })}>{l}</button>)}</div></section>
    </div>
  </form>;
}

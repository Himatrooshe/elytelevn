"use client";
/* eslint-disable @next/next/no-img-element */

import QRCode from "qrcode";
import { useEffect, useState, useTransition } from "react";
import { saveLandingAction, type State } from "../../actions";
import { Notice } from "../../ui";
import { sendToServer, shrink } from "../../upload-client";

type Method = { enabled: boolean; number: string; kind: "send-money" | "payment" | "cash-out"; logo: string; qr: string; note: string };
type Data = { instructions: string; bkash: Method; nagad: Method };
const names = { bkash: "bKash", nagad: "Nagad" } as const;
const colors = { bkash: "#e2136e", nagad: "#f58220" } as const;

function Preview({ number }: { number: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!/^01[3-9]\d{8}$/.test(number)) { setSrc(""); return; }
    let live = true;
    QRCode.toDataURL(number, { margin: 1, width: 180 }).then(url => { if (live) setSrc(url); });
    return () => { live = false; };
  }, [number]);
  return src ? <img className="qr-preview" src={src} alt={`QR code for ${number}`}/> : <p className="muted small">Type a valid 11-digit number to see its QR code.</p>;
}

export function PaymentsForm({ initial }: { initial: Data }) {
  const [data, setData] = useState<Data>(initial);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState("");
  const set = (patch: Partial<Data>) => { setData(d => ({ ...d, ...patch })); setState({}); };
  const setMethod = (key: "bkash" | "nagad", patch: Partial<Method>) => set({ [key]: { ...data[key], ...patch } } as Partial<Data>);
  const upload = async (key: "bkash" | "nagad", field: "logo" | "qr", file: File) => {
    setUploading(`${key}-${field}`); setState({});
    try { setMethod(key, { [field]: (await sendToServer(await shrink(file, 800), "photo.jpg")).url }); }
    catch (error) { setState({ error: error instanceof Error ? error.message : "Upload failed." }); }
    setUploading("");
  };
  return <form className="landing-form" onSubmit={e => { e.preventDefault(); start(async () => setState(await saveLandingAction("payments", data))); }}>
    <p className="muted small">Customers can pay in advance by sending money to your bKash or Nagad number, then entering the transaction ID at checkout. Cash on delivery always stays available. You check each payment in your wallet app and mark the order as paid.</p>
    {(["bkash", "nagad"] as const).map(key => {
      const m = data[key];
      return <div className="card" key={key}>
        <h2><span className="pay-chip" style={{ background: colors[key] }}>{names[key]}</span></h2>
        <label className="check-row"><input type="checkbox" checked={m.enabled} onChange={e => setMethod(key, { enabled: e.target.checked })}/><span>Let customers pay with {names[key]}</span></label>
        <label>{names[key]} number<input value={m.number} inputMode="tel" maxLength={11} placeholder="01XXXXXXXXX" onChange={e => setMethod(key, { number: e.target.value.replace(/\D/g, "") })}/></label>
        <label>Customers should use
          <select value={m.kind} onChange={e => setMethod(key, { kind: e.target.value as Method["kind"] })}>
            <option value="send-money">Send Money (personal account)</option><option value="payment">Payment (merchant account)</option><option value="cash-out">Cash Out (agent account)</option>
          </select></label>
        <label>Extra note for customers <small className="muted">(optional)</small><input value={m.note} maxLength={300} placeholder="For example: use your order name as the reference" onChange={e => setMethod(key, { note: e.target.value })}/></label>
        <div className="qr-row">
          <div><p className="strong">QR code</p>{m.qr ? <img className="qr-preview" src={m.qr} alt={`${names[key]} QR code`}/> : <Preview number={m.number}/>}
            <p className="muted small">{m.qr ? "Showing the QR image you uploaded." : "Made from the number above. It is shown at checkout so customers can scan or copy the number."}</p>
            <div className="image-actions">
              <label className="upload">{uploading === `${key}-qr` ? "Uploading…" : "Upload my own QR image"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={e => { const f = e.target.files?.[0]; if (f) void upload(key, "qr", f); e.target.value = ""; }}/></label>
              {m.qr && <button type="button" className="ghost" onClick={() => setMethod(key, { qr: "" })}>Use the number's QR</button>}
            </div></div>
          <div><p className="strong">Logo</p>{m.logo ? <img className="logo-preview" src={m.logo} alt={`${names[key]} logo`}/> : <span className="pay-chip" style={{ background: colors[key] }}>{names[key]}</span>}
            <p className="muted small">Upload the official logo to show it at checkout. Without one, the name is shown in its colour.</p>
            <div className="image-actions">
              <label className="upload">{uploading === `${key}-logo` ? "Uploading…" : m.logo ? "Change logo" : "Upload logo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={e => { const f = e.target.files?.[0]; if (f) void upload(key, "logo", f); e.target.value = ""; }}/></label>
              {m.logo && <button type="button" className="ghost" onClick={() => setMethod(key, { logo: "" })}>Remove logo</button>}
            </div></div>
        </div>
      </div>;
    })}
    <div className="card"><label>Instructions shown to customers
      <textarea rows={3} maxLength={600} value={data.instructions} onChange={e => set({ instructions: e.target.value })}/></label></div>
    <button className="button" disabled={pending || Boolean(uploading)}>{pending ? "Saving…" : "Save changes"}</button>
    <Notice state={state}/>
  </form>;
}

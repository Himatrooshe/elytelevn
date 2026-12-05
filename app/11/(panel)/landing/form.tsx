"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import { saveLandingAction, type State } from "../../actions";
import { Notice } from "../../ui";
import { shrink, sendToServer } from "../../upload-client";

export type Field =
  | { name: string; label: string; kind: "text" | "area" | "link" | "image"; hint?: string }
  | { name: string; label: string; kind: "number" | "range"; hint?: string; min: number; max: number; step?: number; unit?: string }
  | { name: string; label: string; kind: "check"; hint?: string }
  | { name: string; label: string; kind: "lines"; hint?: string };
type Values = Record<string, unknown>;

const show = (field: Field, value: unknown) => field.kind === "lines" ? (value as string[]).join("\n") : value;

export function SectionForm({ section, fields, initial, fallback }: { section: string; fields: Field[]; initial: Values; fallback: Values }) {
  const [values, setValues] = useState<Values>(initial);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const set = (name: string, value: unknown) => { setValues(v => ({ ...v, [name]: value })); setState({}); };

  const upload = async (name: string, file: File) => {
    setUploading(true); setState({});
    try { set(name, (await sendToServer(await shrink(file, 2400), "photo.jpg")).url); }
    catch (error) { setState({ error: error instanceof Error ? error.message : "Upload failed." }); }
    setUploading(false);
  };

  const submit = () => {
    const input: Values = {};
    for (const f of fields) {
      const v = values[f.name];
      input[f.name] = f.kind === "number" || f.kind === "range" ? Number(v) : f.kind === "lines" ? String(v).split("\n").map(s => s.trim()).filter(Boolean) : v;
    }
    start(async () => setState(await saveLandingAction(section, input)));
  };

  return <form className="card landing-form" onSubmit={e => { e.preventDefault(); submit(); }}>
    {fields.map(f => {
      const value = f.kind === "lines" ? (Array.isArray(values[f.name]) ? (values[f.name] as string[]).join("\n") : String(values[f.name] ?? "")) : values[f.name];
      if (f.kind === "check") return <label key={f.name} className="check-row"><input type="checkbox" checked={Boolean(value)} onChange={e => set(f.name, e.target.checked)}/><span>{f.label}{f.hint && <small className="muted"> {f.hint}</small>}</span></label>;
      if (f.kind === "image") return <div key={f.name} className="image-field">
        <label>{f.label}<input value={String(value ?? "")} onChange={e => set(f.name, e.target.value)}/></label>
        {String(value) && <img src={String(value)} alt="" className="image-preview"/>}
        <div className="image-actions">
          <label className="upload">{uploading ? "Uploading…" : "+ Upload a new photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(f.name, file); e.target.value = ""; }}/></label>
          {value !== fallback[f.name] && <button type="button" className="ghost" onClick={() => set(f.name, fallback[f.name])}>Use the original photo</button>}
        </div>
        {f.hint && <small className="muted">{f.hint}</small>}
      </div>;
      if (f.kind === "range") return <label key={f.name}>{f.label}: <strong>{String(value)}{f.unit}</strong>
        <input type="range" min={f.min} max={f.max} step={f.step ?? 1} value={Number(value)} onChange={e => set(f.name, Number(e.target.value))}/>
        {f.hint && <small className="muted">{f.hint}</small>}</label>;
      if (f.kind === "number") return <label key={f.name}>{f.label}<input type="number" min={f.min} max={f.max} step={f.step ?? 1} value={String(value)} onChange={e => set(f.name, e.target.value)}/>{f.hint && <small className="muted">{f.hint}</small>}</label>;
      if (f.kind === "area" || f.kind === "lines") return <label key={f.name}>{f.label}<textarea rows={f.kind === "lines" ? 5 : 3} value={String(value ?? "")} onChange={e => set(f.name, e.target.value)}/>{f.hint && <small className="muted">{f.hint}</small>}</label>;
      return <label key={f.name}>{f.label}<input value={String(value ?? "")} onChange={e => set(f.name, e.target.value)}/>{f.hint && <small className="muted">{f.hint}</small>}</label>;
    })}
    <button className="button" disabled={pending || uploading}>{pending ? "Saving…" : "Save changes"}</button>
    <Notice state={state}/>
  </form>;
}

export function OrderForm({ initial, names }: { initial: string[]; names: Record<string, string> }) {
  const [list, setList] = useState(initial);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  const move = (i: number, by: number) => { const next = [...list]; [next[i], next[i + by]] = [next[i + by], next[i]]; setList(next); setState({}); };
  return <div className="card">
    <p className="muted small">Use the arrows to move a section up or down.</p>
    <ol className="order-list">{list.map((id, i) => <li key={id}><span>{names[id]}</span>
      <button type="button" className="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${names[id]} up`}>↑</button>
      <button type="button" className="ghost" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${names[id]} down`}>↓</button></li>)}</ol>
    <button className="button" disabled={pending} onClick={() => start(async () => setState(await saveLandingAction("order", { sections: list })))}>{pending ? "Saving…" : "Save order"}</button>
    <Notice state={state}/>
  </div>;
}

type Person = { name: string; role: string; bio: string; image: string };
type Founders = { eyebrow: string; title: string; intro: string; people: Person[] };

export function FoundersForm({ initial }: { initial: Founders }) {
  const [data, setData] = useState<Founders>(initial);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState<number | null>(null);
  const edit = (patch: Partial<Founders>) => { setData(d => ({ ...d, ...patch })); setState({}); };
  const editPerson = (i: number, patch: Partial<Person>) => edit({ people: data.people.map((p, n) => n === i ? { ...p, ...patch } : p) });
  const move = (i: number, by: number) => { const list = [...data.people]; [list[i], list[i + by]] = [list[i + by], list[i]]; edit({ people: list }); };
  const upload = async (i: number, file: File) => {
    setUploading(i); setState({});
    try { editPerson(i, { image: (await sendToServer(await shrink(file, 1600), "photo.jpg")).url }); }
    catch (error) { setState({ error: error instanceof Error ? error.message : "Upload failed." }); }
    setUploading(null);
  };
  return <form className="landing-form" onSubmit={e => { e.preventDefault(); start(async () => setState(await saveLandingAction("founders", data))); }}>
    <div className="card">
      <label>Small text<input value={data.eyebrow} onChange={e => edit({ eyebrow: e.target.value })}/></label>
      <label>Title<input value={data.title} onChange={e => edit({ title: e.target.value })}/></label>
      <label>Text under the title<textarea rows={2} value={data.intro} onChange={e => edit({ intro: e.target.value })}/></label>
    </div>
    {data.people.map((person, i) => <div className="card" key={i}>
      <div className="person-head"><strong>Founder {i + 1}</strong>
        <span><button type="button" className="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button><button type="button" className="ghost" disabled={i === data.people.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button><button type="button" className="ghost danger-text" onClick={() => edit({ people: data.people.filter((_, n) => n !== i) })}>Remove</button></span></div>
      <label>Name<input value={person.name} onChange={e => editPerson(i, { name: e.target.value })}/></label>
      <label>Role<input value={person.role} placeholder="Founder" onChange={e => editPerson(i, { role: e.target.value })}/></label>
      <label>About<textarea rows={4} value={person.bio} onChange={e => editPerson(i, { bio: e.target.value })}/></label>
      <div className="image-field">
        {person.image && <img src={person.image} alt="" className="image-preview"/>}
        <div className="image-actions">
          <label className="upload">{uploading === i ? "Uploading…" : person.image ? "Change photo" : "+ Upload a photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading !== null} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(i, file); e.target.value = ""; }}/></label>
          {person.image && <button type="button" className="ghost" onClick={() => editPerson(i, { image: "" })}>Remove photo</button>}
        </div>
      </div>
    </div>)}
    {data.people.length < 6 && <button type="button" className="button secondary" onClick={() => edit({ people: [...data.people, { name: "", role: "", bio: "", image: "" }] })}>+ Add a founder</button>}
    <p className="muted small">The Our founders page and its footer link appear once at least one founder is added.</p>
    <button className="button" disabled={pending || uploading !== null}>{pending ? "Saving…" : "Save changes"}</button>
    <Notice state={state}/>
  </form>;
}

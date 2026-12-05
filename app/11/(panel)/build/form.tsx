"use client";

import { useState, useTransition } from "react";
import { saveLandingAction, type State } from "../../actions";
import { Notice } from "../../ui";

type Bundle = { eyebrow: string; title: string; text: string; slugs: string[] };
type Build = { eyebrow: string; title: string; text: string; button: string; bundles: Bundle[] };
type Product = { slug: string; name: string };

export function BuildForm({ initial, products }: { initial: Build; products: Product[] }) {
  const [data, setData] = useState<Build>(initial);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  const edit = (patch: Partial<Build>) => { setData(d => ({ ...d, ...patch })); setState({}); };
  const editBundle = (i: number, patch: Partial<Bundle>) => edit({ bundles: data.bundles.map((b, n) => n === i ? { ...b, ...patch } : b) });
  const move = (i: number, by: number) => { const list = [...data.bundles]; [list[i], list[i + by]] = [list[i + by], list[i]]; edit({ bundles: list }); };
  const toggle = (i: number, slug: string) => { const have = data.bundles[i].slugs; editBundle(i, { slugs: have.includes(slug) ? have.filter(s => s !== slug) : [...have, slug] }); };
  return <form className="landing-form" onSubmit={e => { e.preventDefault(); start(async () => setState(await saveLandingAction("build", data))); }}>
    <div className="card"><h2>Page text</h2>
      <label>Small text<input value={data.eyebrow} onChange={e => edit({ eyebrow: e.target.value })}/></label>
      <label>Title<input value={data.title} onChange={e => edit({ title: e.target.value })}/></label>
      <label>Text under the title<textarea rows={2} value={data.text} onChange={e => edit({ text: e.target.value })}/></label>
      <label>Button text<input value={data.button} onChange={e => edit({ button: e.target.value })}/></label>
    </div>
    {!data.bundles.length && <p className="muted small">No products are chosen yet, so the page shows only its title and text. Add a section below and tick the products you want on the page.</p>}
    {data.bundles.map((b, i) => <div className="card" key={i}>
      <div className="person-head"><strong>Section {i + 1}</strong>
        <span><button type="button" className="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button><button type="button" className="ghost" disabled={i === data.bundles.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button><button type="button" className="ghost danger-text" onClick={() => edit({ bundles: data.bundles.filter((_, n) => n !== i) })}>Remove</button></span></div>
      <label>Small text<input value={b.eyebrow} placeholder="Complete the fit" onChange={e => editBundle(i, { eyebrow: e.target.value })}/></label>
      <label>Title<input value={b.title} placeholder="Winter set" onChange={e => editBundle(i, { title: e.target.value })}/></label>
      <label>Text<input value={b.text} onChange={e => editBundle(i, { text: e.target.value })}/></label>
      <fieldset className="pick-products"><legend>Products shown in this section ({b.slugs.length} picked, up to 6)</legend>
        {products.map(p => <label key={p.slug} className="check-row"><input type="checkbox" checked={b.slugs.includes(p.slug)} disabled={!b.slugs.includes(p.slug) && b.slugs.length >= 6} onChange={() => toggle(i, p.slug)}/><span>{p.name}</span></label>)}
        {!products.length && <p className="muted small">No active products yet.</p>}
      </fieldset>
    </div>)}
    {data.bundles.length < 6 && <button type="button" className="button secondary" onClick={() => edit({ bundles: [...data.bundles, { eyebrow: "", title: "", text: "", slugs: [] }] })}>+ Add a product section</button>}
    <p className="muted small">Only the products you tick are shown on the page. Customers pick a size for each one and add them to the bag together. Products that are out of stock are left out.</p>
    <button className="button" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
    <Notice state={state}/>
  </form>;
}

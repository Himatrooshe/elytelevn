"use client";

import { useState, useTransition } from "react";
import { saveLandingAction, type State } from "../../actions";
import { Notice } from "../../ui";

type Item = { title: string; text: string; slugs: string[]; price: number };
type Data = { eyebrow: string; title: string; text: string; items: Item[] };
type Product = { slug: string; name: string; price: number };

export function BundlesForm({ initial, products }: { initial: Data; products: Product[] }) {
  const [data, setData] = useState<Data>(initial);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  const edit = (patch: Partial<Data>) => { setData(d => ({ ...d, ...patch })); setState({}); };
  const editItem = (i: number, patch: Partial<Item>) => edit({ items: data.items.map((b, n) => n === i ? { ...b, ...patch } : b) });
  const move = (i: number, by: number) => { const list = [...data.items]; [list[i], list[i + by]] = [list[i + by], list[i]]; edit({ items: list }); };
  const toggle = (i: number, slug: string) => { const have = data.items[i].slugs; editItem(i, { slugs: have.includes(slug) ? have.filter(s => s !== slug) : [...have, slug] }); };
  const regular = (b: Item) => b.slugs.reduce((sum, slug) => sum + (products.find(p => p.slug === slug)?.price ?? 0), 0);
  return <form className="landing-form" onSubmit={e => { e.preventDefault(); start(async () => setState(await saveLandingAction("bundles", data))); }}>
    <div className="card"><h2>Page text</h2>
      <label>Small text<input value={data.eyebrow} onChange={e => edit({ eyebrow: e.target.value })}/></label>
      <label>Title<input value={data.title} onChange={e => edit({ title: e.target.value })}/></label>
      <label>Text under the title<textarea rows={2} value={data.text} onChange={e => edit({ text: e.target.value })}/></label>
    </div>
    {!data.items.length && <p className="muted small">No bundles yet, so the Bundles page shows only its title and text.</p>}
    {data.items.map((b, i) => <div className="card" key={i}>
      <div className="person-head"><strong>Bundle {i + 1}</strong>
        <span><button type="button" className="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button><button type="button" className="ghost" disabled={i === data.items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button><button type="button" className="ghost danger-text" onClick={() => edit({ items: data.items.filter((_, n) => n !== i) })}>Remove</button></span></div>
      <label>Bundle name<input value={b.title} placeholder="Winter set" onChange={e => editItem(i, { title: e.target.value })}/></label>
      <label>Short text<input value={b.text} onChange={e => editItem(i, { text: e.target.value })}/></label>
      <fieldset className="pick-products"><legend>Products in this bundle ({b.slugs.length} picked, 2 to 6)</legend>
        {products.map(p => <label key={p.slug} className="check-row"><input type="checkbox" checked={b.slugs.includes(p.slug)} disabled={!b.slugs.includes(p.slug) && b.slugs.length >= 6} onChange={() => toggle(i, p.slug)}/><span>{p.name} <small className="muted">Tk {p.price.toLocaleString("en-US")}</small></span></label>)}
        {!products.length && <p className="muted small">No active products yet.</p>}
      </fieldset>
      <label>Bundle price (Tk)<input type="number" min="0" value={b.price} onChange={e => editItem(i, { price: Number(e.target.value) })}/>
        <small className="muted">{b.slugs.length >= 2 ? `The products cost Tk ${regular(b).toLocaleString("en-US")} separately. ` : ""}The price when a customer buys all of them together. Use 0 for no special price.</small></label>
      {b.price > 0 && b.slugs.length >= 2 && b.price >= regular(b) && <p className="notice error">This price is not lower than buying them separately, so there will be no saving.</p>}
    </div>)}
    {data.items.length < 12 && <button type="button" className="button secondary" onClick={() => edit({ items: [...data.items, { title: "", text: "", slugs: [], price: 0 }] })}>+ Add a bundle</button>}
    <p className="muted small">The saving is applied automatically in the cart and at checkout whenever a customer has every product of a bundle, even if they add them one by one. A bundle only shows on the page when all its products are in stock.</p>
    <button className="button" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
    <Notice state={state}/>
  </form>;
}

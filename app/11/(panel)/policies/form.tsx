"use client";

import { useState, useTransition } from "react";
import { slugify } from "../../../../lib/shared";
import { saveLandingAction, type State } from "../../actions";
import { Notice } from "../../ui";

type Page = { title: string; slug: string; body: string };

export function PoliciesForm({ initial }: { initial: Page[] }) {
  const [pages, setPages] = useState<Page[]>(initial);
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  const edit = (list: Page[]) => { setPages(list); setState({}); };
  const editPage = (i: number, patch: Partial<Page>) => edit(pages.map((p, n) => n === i ? { ...p, ...patch } : p));
  const move = (i: number, by: number) => { const list = [...pages]; [list[i], list[i + by]] = [list[i + by], list[i]]; edit(list); };
  // Each page's web address comes from its title; a second page with the same title gets a number.
  const withSlugs = () => { const seen = new Map<string, number>(); return pages.map(p => { const base = slugify(p.title); const n = (seen.get(base) ?? 0) + 1; seen.set(base, n); return { ...p, slug: n > 1 ? `${base}-${n}` : base }; }); };
  return <form className="landing-form wide-form" onSubmit={e => { e.preventDefault(); start(async () => setState(await saveLandingAction("policies", { items: withSlugs() }))); }}>
    <p className="muted small">Each page here is a separate policy page on the website (for example Return policy, Refund policy). All of them are listed in the footer and on the Help page. The title becomes the page address.</p>
    {!pages.length && <p className="muted">No policy pages yet.</p>}
    {pages.map((p, i) => <div className="card" key={i}>
      <div className="person-head"><strong>Page {i + 1}{p.title && <small className="muted"> · /policies/{slugify(p.title)}</small>}</strong>
        <span><button type="button" className="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button><button type="button" className="ghost" disabled={i === pages.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button><button type="button" className="ghost danger-text" onClick={() => edit(pages.filter((_, n) => n !== i))}>Delete</button></span></div>
      <label>Page title<input value={p.title} maxLength={80} placeholder="Return policy" onChange={e => editPage(i, { title: e.target.value })}/></label>
      <label>Text<textarea rows={16} value={p.body} onChange={e => editPage(i, { body: e.target.value })}/>
        <small className="muted">Start a line with ## for a heading, with - for a bullet point, or with 1. for a numbered point. Put **two stars** around words to make them bold. Use <code>{"{{shop}}"}</code> for your shop name, <code>{"{{days}}"}</code> for the days to report a problem, <code>{"{{country}}"}</code>, <code>{"{{phone}}"}</code> and <code>{"{{email}}"}</code>. They are filled in from Settings, so changing a number there updates every page.</small></label>
    </div>)}
    {pages.length < 12 && <button type="button" className="button secondary" onClick={() => edit([...pages, { title: "", slug: "", body: "" }])}>+ Add a page</button>}
    <button className="button" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
    <Notice state={state}/>
  </form>;
}

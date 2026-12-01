"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import type { State } from "./actions";

export function Nav() {
  const path = usePathname();
  const items = [["orders", "Orders", "M6 3h12l1 18-3-2-2 2-2-2-2 2-2-2-3 2L6 3Zm3 5h6m-6 4h6"], ["products", "Products", "m8 3-5 4 3 4 2-1v11h8V10l2 1 3-4-5-4c-1 3-7 3-8 0Z"], ["customers", "Customers", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10c1-8 13-8 14 0m0-17a4 4 0 0 1 0 7m3 10c0-3-1-5-3-6"]];
  return <nav className="nav" aria-label="Admin">{items.map(([slug, label, d]) => <Link key={slug} href={`/11/${slug}`} aria-current={path.startsWith(`/11/${slug}`) ? "page" : undefined}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>{label}</Link>)}</nav>;
}

export function ThemeToggle() {
  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("elyteelevn-theme", next); } catch { /* storage unavailable */ }
  };
  return <button type="button" className="ghost theme" onClick={toggle} aria-label="Switch between light and dark mode"><span className="to-dark">☾ Dark mode</span><span className="to-light">☀ Light mode</span></button>;
}

export function Notice({ state }: { state: State }) {
  if (state.error) return <p className="notice error" role="alert">{state.error}</p>;
  if (state.ok) return <p className="notice ok" role="status">{state.ok}</p>;
  return null;
}

export function Submit({ children, className = "button" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? "Please wait…" : children}</button>;
}

export function ActionForm({ action, children, className }: { action: (state: State, form: FormData) => Promise<State>; children: React.ReactNode; className?: string }) {
  const [state, run] = useActionState(action, {});
  // Submitting through onSubmit keeps typed values in place when the server returns an error.
  return <form className={className} action={run} onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => run(data)); }}>{children}<Notice state={state}/></form>;
}

// A button that runs one server action, optionally asking for a second click first.
export function ActionButton({ action, children, className = "button", confirm }: { action: () => Promise<State>; children: React.ReactNode; className?: string; confirm?: string }) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<State>({});
  const run = () => start(async () => { setAsking(false); setState(await action() ?? {}); });
  return <span className="action">
    {asking ? <><span>{confirm}</span><button type="button" className="button danger" onClick={run}>Yes, continue</button><button type="button" className="ghost" onClick={() => setAsking(false)}>No</button></>
      : <button type="button" className={className} disabled={pending} onClick={() => confirm ? setAsking(true) : run()}>{pending ? "Please wait…" : children}</button>}
    {state.error && <Notice state={state}/>}
  </span>;
}

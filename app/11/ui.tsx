"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import type { State } from "./actions";

export function Nav() {
  const path = usePathname();
  const items = [["dashboard", "Dashboard", "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"], ["orders", "Orders", "M6 3h12l1 18-3-2-2 2-2-2-2 2-2-2-3 2L6 3Zm3 5h6m-6 4h6"], ["products", "Products", "m8 3-5 4 3 4 2-1v11h8V10l2 1 3-4-5-4c-1 3-7 3-8 0Z"], ["landing", "Landing page", "M3 4h18v6H3zM3 14h8v6H3zm12 0h6v6h-6z"], ["categories", "Categories", "M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"], ["labels", "Labels", "M3 12V4h8l10 10-8 8L3 12Zm5-4h.01"], ["build", "Build your fit", "M12 3 3 7.500l9 4.500 9-4.500L12 3Zm-9 9 9 4.500 9-4.500M3 16.500 12 21l9-4.500"], ["bundles", "Bundles", "M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"], ["payments", "Payments", "M3 7h18v12H3zM3 11h18M7 15h4"], ["policies", "Policies", "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"], ["customers", "Customers", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10c1-8 13-8 14 0m0-17a4 4 0 0 1 0 7m3 10c0-3-1-5-3-6"], ["settings", "Settings", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7.600 7.600 0 0 0-2-1.2L14.700 3h-4l-.4 2.600a7.600 7.600 0 0 0-2 1.200l-2.300-.9-2 3.400 2 1.500a7.400 7.400 0 0 0 0 2.400l-2 1.500 2 3.400 2.300-.9a7.600 7.600 0 0 0 2 1.200l.4 2.600h4l.4-2.600a7.600 7.600 0 0 0 2-1.200l2.300.9 2-3.400-2-1.500c.1-.4.1-.8.1-1.200Z"], ["account", "Account", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-4 4-6 8-6s8 2 8 6"]];
  return <nav className="nav" aria-label="Admin">{items.map(([slug, label, d]) => <Link key={slug} href={slug === "dashboard" ? "/11" : `/11/${slug}`} aria-current={(slug === "dashboard" ? path === "/11" : path.startsWith(`/11/${slug}`)) ? "page" : undefined}>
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

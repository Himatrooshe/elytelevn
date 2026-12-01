import Link from "next/link";
import { title } from "../../lib/shared";

export function Status({ value }: { value: string }) { return <span className={`status s-${value}`}>{title(value)}</span>; }

export function Heading({ name, children, back }: { name: string; children?: React.ReactNode; back?: [string, string] }) {
  return <header className="heading"><div>{back && <Link className="muted small" href={back[0]}>← {back[1]}</Link>}<h1>{name}</h1></div><div className="heading-actions">{children}</div></header>;
}

export function Search({ query, placeholder, hidden }: { query: string; placeholder: string; hidden?: Record<string, string> }) {
  return <form className="search" role="search">{Object.entries(hidden ?? {}).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v}/>)}<input type="search" name="q" defaultValue={query} placeholder={placeholder} aria-label={placeholder}/><button className="button secondary">Search</button></form>;
}

export function Pager({ page, more, params }: { page: number; more: boolean; params: Record<string, string> }) {
  const href = (n: number) => `?${new URLSearchParams({ ...params, page: String(n) })}`;
  if (page === 1 && !more) return null;
  return <nav className="pager" aria-label="Pages">{page > 1 && <Link className="button secondary" href={href(page - 1)}>Previous</Link>}<span className="muted">Page {page}</span>{more && <Link className="button secondary" href={href(page + 1)}>Next</Link>}</nav>;
}

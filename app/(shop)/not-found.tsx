import Link from "next/link";

export default function NotFound() {
  return <main className="checkout done"><p className="eyebrow">404</p><h1>Page not found</h1><p>This page or product is no longer available.</p><Link className="button" href="/shop">See the collection</Link></main>;
}

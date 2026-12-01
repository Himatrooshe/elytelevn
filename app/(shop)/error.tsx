"use client";

export default function ShopError({ retry }: { error: Error; retry: () => void }) {
  return <main className="checkout done"><h1>Something went wrong</h1><p>We couldn&apos;t load this page. Your cart is safe.</p><button className="button" onClick={() => retry()}>Try again</button></main>;
}

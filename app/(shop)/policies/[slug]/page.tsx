import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLanding } from "../../../../lib/landing";
import { Policy } from "../../policy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const page = (await getLanding()).policies.items.find(i => i.slug === slug);
  return { title: page?.title ?? "Policy", description: page ? `${page.title} for elyteelevn orders: what to expect and what to do.` : undefined, alternates: { canonical: `/policies/${slug}` } };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { policies, store } = await getLanding();
  const slug = (await params).slug;
  const page = policies.items.find(i => i.slug === slug);
  if (!page) notFound();
  return <main className="help policy">
    <h1>{page.title}</h1>
    <Policy text={page.body} vars={{ shop: store.shopName, days: store.reportDays, country: store.country, phone: store.phone, email: store.email }}/>
    {policies.items.length > 1 && <nav className="policy-links" aria-label="Other policies"><p className="eyebrow">More policies</p>{policies.items.filter(i => i.slug !== slug).map(i => <Link key={i.slug} href={`/policies/${i.slug}`}>{i.title}</Link>)}</nav>}
  </main>;
}

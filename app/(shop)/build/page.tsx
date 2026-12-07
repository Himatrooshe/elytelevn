import type { Metadata } from "next";
import { getLanding } from "../../../lib/landing";
import { snippet } from "../../../lib/seo";
import { Bundle } from "../components";

export async function generateMetadata(): Promise<Metadata> { const { build } = await getLanding(); return { title: build.title, description: snippet(build.text, "Build your own elyteelevn outfit from hoodies, sweatshirts and sweatpants."), alternates: { canonical: "/build" } }; }

export default async function BuildPage() {
  const { build } = await getLanding();
  return <main className="build-page">
    <section className="build-hero"><div>{build.eyebrow && <p className="eyebrow">{build.eyebrow}</p>}<h1>{build.title}</h1>{build.text && <p>{build.text}</p>}</div></section>
    {build.bundles.map((bundle, i) => <Bundle key={i} slugs={bundle.slugs} eyebrow={bundle.eyebrow} title={bundle.title} text={bundle.text} button={build.button}/>)}
  </main>;
}

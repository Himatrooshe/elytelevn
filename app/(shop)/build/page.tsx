import type { Metadata } from "next";
import { getCatalog } from "../catalog-server";
import { Bundle } from "../components";

export const metadata: Metadata = { title: "Build your fit" };
export default async function BuildPage() {
  const slugs = [...new Map((await getCatalog()).map(p => [p.category, p.slug])).values()].slice(0, 3);
  return <main className="build-page"><section className="build-hero"><div><p className="eyebrow">Bundles</p><h1>Build your fit</h1><p>Pick a size for each piece and add the whole look at once.</p></div></section>{slugs.length > 0 && <Bundle slugs={slugs}/>}</main>;
}

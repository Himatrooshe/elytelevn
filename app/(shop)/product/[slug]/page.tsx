import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brand, jsonLd, productSchema, snippet } from "../../../../lib/seo";
import { getCatalog } from "../../catalog-server";
import { ProductView } from "./view";

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => { const { slug } = await params; return (await getCatalog()).find(p => p.slug === slug); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const product = await find(props);
  if (!product) return {};
  const description = snippet(product.description, `${product.name} by ${brand}: ${product.category.toLowerCase()} from Bangladesh. Cash on delivery across Bangladesh.`);
  return { title: product.name, description, alternates: { canonical: `/product/${product.slug}` }, openGraph: { siteName: brand, title: product.name, description, url: `/product/${product.slug}`, ...(product.images[0] ? { images: product.images[0] } : {}) } };
}

export default async function ProductPage(props: Props) {
  const product = await find(props);
  if (!product) notFound();
  return <><script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productSchema(product))}/><ProductView product={product} key={product.slug}/></>;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "../../catalog-server";
import { ProductView } from "./view";

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => { const { slug } = await params; return (await getCatalog()).find(p => p.slug === slug); };

export async function generateMetadata(props: Props): Promise<Metadata> { const product = await find(props); return { title: product?.name, description: product?.description, openGraph: product?.images[0] ? { title: product.name, images: product.images[0] } : undefined }; }

export default async function ProductPage(props: Props) {
  const product = await find(props);
  if (!product) notFound();
  return <ProductView product={product} key={product.slug}/>;
}

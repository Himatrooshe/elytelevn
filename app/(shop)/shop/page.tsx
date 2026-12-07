import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopClient } from "../components";

export const metadata: Metadata = { title: "Shop all streetwear", description: "Shop every elyteelevn hoodie, sweatshirt and pair of sweatpants. Cash on delivery across Bangladesh.", alternates: { canonical: "/shop" } };
export default function ShopPage() { return <Suspense fallback={<main className="shop"/>}><ShopClient/></Suspense>; }

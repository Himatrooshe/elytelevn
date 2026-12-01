import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopClient } from "../components";

export const metadata: Metadata = { title: "Shop" };
export default function ShopPage() { return <Suspense fallback={<main className="shop"/>}><ShopClient/></Suspense>; }

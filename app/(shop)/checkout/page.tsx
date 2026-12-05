import type { Metadata } from "next";
import { getLanding } from "../../../lib/landing";
import { CheckoutForm } from "./form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function CheckoutPage() {
  const { store } = await getLanding();
  return <CheckoutForm fees={{ feeDhaka: store.feeDhaka, feeOutside: store.feeOutside, freeOver: store.freeOver }}/>;
}

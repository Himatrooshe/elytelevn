import type { Metadata } from "next";
import QRCode from "qrcode";
import { getLanding } from "../../../lib/landing";
import { CheckoutForm, type Wallet } from "./form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const { store, payments } = await getLanding();
  const wallets: Wallet[] = [];
  for (const key of ["bkash", "nagad"] as const) {
    const m = payments[key];
    if (!m.enabled || !m.number) continue;
    // The code is made here from the number. A QR image uploaded in the admin replaces it.
    const qrSvg = m.qr ? "" : await QRCode.toString(m.number, { type: "svg", margin: 1, width: 180, color: { dark: "#000000", light: "#ffffff" } });
    wallets.push({ key, name: key === "bkash" ? "bKash" : "Nagad", number: m.number, kind: m.kind, logo: m.logo, qr: m.qr, qrSvg, note: m.note });
  }
  return <CheckoutForm fees={{ feeDhaka: store.feeDhaka, feeOutside: store.feeOutside, freeOver: store.freeOver }} wallets={wallets} instructions={payments.instructions}/>;
}

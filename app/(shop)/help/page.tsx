import type { Metadata } from "next";
import Link from "next/link";
import { getLanding } from "../../../lib/landing";

export const metadata: Metadata = { title: "Help", description: "Delivery, payment, privacy and terms for elyteelevn orders.", alternates: { canonical: "/help" } };

export default async function HelpPage() {
  const { store, payments, policies } = await getLanding();
  const payNow = [payments.bkash.enabled && payments.bkash.number && "bKash", payments.nagad.enabled && payments.nagad.number && "Nagad"].filter(Boolean).join(" or ");
  const business = store;
  const hasContact = Boolean(store.phone || store.email || store.instagram);
  return <main className="help"><h1>Help</h1>
    <section id="delivery"><h2>Delivery &amp; payment</h2><p>{payNow ? `You can pay cash on delivery, or pay in advance with ${payNow}.` : "We take cash on delivery: you pay when your order arrives."} Delivery costs Tk {store.feeDhaka} inside Dhaka and Tk {store.feeOutside} outside Dhaka.{store.freeOver > 0 && ` Delivery is free on orders of Tk ${store.freeOver.toLocaleString("en-US")} or more.`}</p></section>
    {policies.items.length > 0 && <section id="policies"><h2>Policies</h2>{policies.items.map(i => <p key={i.slug}><Link href={`/policies/${i.slug}`}>{i.title}</Link></p>)}</section>}
    {hasContact && <section id="contact"><h2>Contact</h2>
      {business.phone && <p>Phone: <a href={`tel:${business.phone}`}>{business.phone}</a></p>}
      {business.email && <p>Email: <a href={`mailto:${business.email}`}>{business.email}</a></p>}
      {business.instagram && <p><a href={business.instagram} rel="noreferrer">Instagram</a></p>}
    </section>}
    <section id="privacy"><h2>Privacy policy</h2>
      <p>When you place an order we collect your name, mobile number, delivery address, any order note and, if you give it, your email address. We use these details to process, confirm and deliver your order.</p>
      <p>Your cart and light or dark mode choice are saved in your own browser. {hasContact ? "Contact us" : "You can ask us"} to correct or delete your details.</p>
    </section>
    <section id="terms"><h2>Terms of service</h2>
      <p>Prices are in Bangladeshi taka. The total shown at checkout includes the delivery charge.</p>
      <p>Placing an order asks us to deliver the items to the address you give. We may call you to confirm it, and we may cancel an order if an item is unavailable, the details are wrong or we cannot reach you.</p>
      <p>Product colors can look slightly different on different screens.</p>
    </section>
  </main>;
}

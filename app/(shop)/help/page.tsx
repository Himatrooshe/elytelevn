import type { Metadata } from "next";
import { deliveryFees } from "../../../lib/shared";
import { business, hasContact } from "../business";

export const metadata: Metadata = { title: "Help", description: "Delivery, payment, privacy and terms for elyteelevn orders." };

export default function HelpPage() {
  return <main className="help"><h1>Help</h1>
    <section id="delivery"><h2>Delivery &amp; payment</h2><p>We take cash on delivery: you pay when your order arrives. Delivery costs Tk {deliveryFees.dhaka} inside Dhaka and Tk {deliveryFees.outside} outside Dhaka.</p></section>
    {business.returns && <section id="returns"><h2>Return &amp; exchange</h2><p>{business.returns}</p></section>}
    {hasContact && <section id="contact"><h2>Contact</h2>
      {business.phone && <p>Phone: <a href={`tel:${business.phone}`}>{business.phone}</a></p>}
      {business.email && <p>Email: <a href={`mailto:${business.email}`}>{business.email}</a></p>}
      {business.instagram && <p><a href={business.instagram} rel="noreferrer">Instagram</a></p>}
    </section>}
    <section id="privacy"><h2>Privacy policy</h2>
      <p>When you place an order we collect your name, mobile number, delivery address, any order note and, if you give it, your email address. We use these details to process, confirm and deliver your order.</p>
      <p>Order records are kept in our database and in a Google Sheet backup, and order emails are sent through Google. Our website uses outside providers for hosting, database and image storage. We do not take card or online payments.</p>
      <p>Your cart and light or dark mode choice are saved in your own browser. {hasContact ? "Contact us" : "You can ask us"} to correct or delete your details.</p>
    </section>
    <section id="terms"><h2>Terms of service</h2>
      <p>Prices are in Bangladeshi taka. The total shown at checkout includes the delivery charge.</p>
      <p>Placing an order asks us to deliver the items to the address you give. We may call you to confirm it, and we may cancel an order if an item is unavailable, the details are wrong or we cannot reach you.</p>
      <p>Product colors can look slightly different on different screens.</p>
    </section>
  </main>;
}

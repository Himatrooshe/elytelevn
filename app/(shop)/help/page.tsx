import type { Metadata } from "next";

export const metadata: Metadata = { title: "Help" };

// Placeholder policies. Replace with your real terms before launch.
const topics = [
  ["delivery", "Delivery", "Delivery times and charges will be published here."],
  ["returns", "Return & exchange", "Exchange and return conditions will be published here."],
  ["contact", "Contact", "Contact details will be published here."],
  ["privacy", "Privacy policy", "Our privacy policy will be published here."],
  ["terms", "Terms of service", "Our terms of service will be published here."],
];

export default function HelpPage() { return <main className="help"><h1>Help</h1>{topics.map(([id, title, text]) => <section id={id} key={id}><h2>{title}</h2><p>{text}</p></section>)}</main>; }

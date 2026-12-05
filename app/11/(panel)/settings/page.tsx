import { defaults, getLanding } from "../../../../lib/landing";
import { requireAdmin } from "../../../../lib/session";
import { Heading } from "../../parts";
import { SectionForm, type Field } from "../landing/form";

export const metadata = { title: "Store settings" };

const fields: Field[] = [
  { name: "feeDhaka", label: "Delivery charge inside Dhaka (Tk)", kind: "number", min: 0, max: 5000 },
  { name: "feeOutside", label: "Delivery charge outside Dhaka (Tk)", kind: "number", min: 0, max: 5000 },
  { name: "freeOver", label: "Free delivery on orders of (Tk)", kind: "number", min: 0, max: 1000000, hint: "Orders at or above this amount get free delivery. Use 0 to turn it off." },
  { name: "phone", label: "Shop phone number", kind: "text", hint: "Shown on the Help page. Leave empty to hide it." },
  { name: "email", label: "Shop email", kind: "text", hint: "Shown on the Help page. Leave empty to hide it." },
  { name: "instagram", label: "Instagram link", kind: "text", hint: "For example https://www.instagram.com/yourshop/ . Leave empty to hide it." },
  { name: "returns", label: "Return and exchange rules", kind: "area", hint: "Write the rules in your own words. Leave empty to hide the section and its footer link." },
];

export default async function Settings() {
  await requireAdmin();
  const { store } = await getLanding();
  return <>
    <Heading name="Store settings"/>
    <p className="muted">These apply to the checkout, the Help page and the footer as soon as you save.</p>
    <SectionForm section="store" fields={fields} initial={store} fallback={defaults.store}/>
    <section className="card soon">
      <h2>Courier booking <span className="pill">Coming soon</span></h2>
      <p className="muted">Send an order to Steadfast or Pathao with one click and save the tracking number on the order. This will be added once the courier account is connected.</p>
    </section>
  </>;
}

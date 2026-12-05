import { getLanding } from "../../../../lib/landing";
import { requireAdmin } from "../../../../lib/session";
import { Heading } from "../../parts";
import { PaymentsForm } from "./form";

export const metadata = { title: "Payments" };

export default async function Payments() {
  await requireAdmin();
  const { payments } = await getLanding();
  return <>
    <Heading name="Payments"/>
    <PaymentsForm initial={payments}/>
  </>;
}

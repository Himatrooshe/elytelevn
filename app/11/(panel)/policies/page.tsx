import { getLanding } from "../../../../lib/landing";
import { requireAdmin } from "../../../../lib/session";
import { Heading } from "../../parts";
import { PoliciesForm } from "./form";

export const metadata = { title: "Policies" };

export default async function Policies() {
  await requireAdmin();
  const { policies } = await getLanding();
  return <>
    <Heading name="Policies"/>
    <PoliciesForm initial={policies.items}/>
  </>;
}

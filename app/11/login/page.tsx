import { redirect } from "next/navigation";
import { getAdmin } from "../../../lib/session";
import { login } from "../actions";
import { ActionForm, Submit } from "../ui";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/11/orders");
  return <main className="center-page"><ActionForm action={login} className="card login">
    <p className="brand">ELYTE ELEVN</p><h1>Sign in</h1>
    <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={200}/></label>
    <Submit className="button wide">Sign in</Submit>
  </ActionForm></main>;
}

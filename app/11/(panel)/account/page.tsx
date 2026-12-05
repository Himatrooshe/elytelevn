import { asc } from "drizzle-orm";
import { db } from "../../../../db";
import { admins } from "../../../../db/schema";
import { date } from "../../../../lib/shared";
import { requireAdmin } from "../../../../lib/session";
import { addAdminAction, changePasswordAction, removeAdminAction } from "../../actions";
import { Heading } from "../../parts";
import { ActionButton, ActionForm, Submit } from "../../ui";

export const metadata = { title: "Account" };

export default async function Account() {
  const me = await requireAdmin();
  const list = await db.select().from(admins).orderBy(asc(admins.id));
  return <>
    <Heading name="Account"/>
    <ActionForm action={changePasswordAction} className="card narrow"><h2>Change my password</h2>
      <label>Current password<input type="password" name="current" required autoComplete="current-password"/></label>
      <label>New password<input type="password" name="next" required minLength={10} autoComplete="new-password"/><small className="muted">At least 10 characters.</small></label>
      <label>New password again<input type="password" name="confirm" required minLength={10} autoComplete="new-password"/></label>
      <Submit>Change password</Submit>
    </ActionForm>
    <section className="card narrow"><h2>Admins</h2>
      <ul className="history">{list.map(a => <li key={a.id}><span><strong>{a.username}</strong>{a.id === me.id && <small className="muted"> · you</small>} <small className="muted">added {date(a.createdAt)}</small></span>
        {a.id !== me.id && <ActionButton action={removeAdminAction.bind(null, a.id)} className="ghost danger-text" confirm={`Remove ${a.username}?`}>Remove</ActionButton>}</li>)}</ul>
    </section>
    <ActionForm action={addAdminAction} className="card narrow"><h2>Add an admin</h2>
      <label>Username<input name="username" required minLength={3} maxLength={32} autoComplete="off"/></label>
      <label>Password<input type="password" name="password" required minLength={10} autoComplete="new-password"/><small className="muted">At least 10 characters. Tell the person privately.</small></label>
      <Submit>Add admin</Submit>
    </ActionForm>
  </>;
}

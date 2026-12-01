import { requireAdmin } from "../../../lib/session";
import { logout } from "../actions";
import { Nav, Submit, ThemeToggle } from "../ui";

export default async function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const admin = await requireAdmin();
  return <div className="shell">
    <aside className="sidebar">
      <p className="brand">ELYTE ELEVN<small>Admin</small></p>
      <Nav/>
      <div className="account"><span className="muted small">Signed in as <strong>{admin.username}</strong></span><ThemeToggle/><form action={logout}><Submit className="ghost">Sign out</Submit></form></div>
    </aside>
    <main className="content">{children}</main>
  </div>;
}

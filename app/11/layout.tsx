import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = { title: { default: "Admin · elyteelevn", template: "%s · elyteelevn admin" }, robots: { index: false, follow: false } };

// Applies the saved or system theme before the first paint.
const themeScript = `(function(){var t;try{t=localStorage.getItem("elyteelevn-theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

export default function AdminRoot({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body>{children}</body></html>;
}

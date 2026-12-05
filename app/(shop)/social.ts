// Turns a profile link into the text shown in the footer, such as @elyteelevn.
export function describeLink(url: string) {
  try {
    const link = new URL(url);
    const host = link.hostname.replace(/^www\./, "");
    const first = link.pathname.split("/").filter(Boolean)[0] ?? "";
    const handle = first ? (first.startsWith("@") ? first : `@${first}`) : host;
    return { label: ["instagram.com", "tiktok.com", "x.com", "twitter.com"].includes(host) ? handle : first && ["facebook.com", "youtube.com", "m.facebook.com"].includes(host) ? `${host.split(".")[0][0].toUpperCase()}${host.split(".")[0].slice(1)} · ${first.replace(/^@/, "")}` : host, instagram: host === "instagram.com" };
  } catch { return { label: url, instagram: false }; }
}

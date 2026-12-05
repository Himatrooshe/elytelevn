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

export type Platform = "instagram" | "facebook" | "x" | "tiktok" | "youtube" | "linkedin" | "whatsapp" | "web";
const hosts: [Platform, RegExp][] = [["instagram", /(^|\.)instagram\.com$/], ["facebook", /(^|\.)(facebook|fb)\.(com|me)$/], ["x", /(^|\.)(x|twitter)\.com$/], ["tiktok", /(^|\.)tiktok\.com$/], ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/], ["linkedin", /(^|\.)linkedin\.com$/], ["whatsapp", /(^|\.)(wa\.me|whatsapp\.com)$/]];
export const platformNames: Record<Platform, string> = { instagram: "Instagram", facebook: "Facebook", x: "X", tiktok: "TikTok", youtube: "YouTube", linkedin: "LinkedIn", whatsapp: "WhatsApp", web: "Website" };

// Works out which social network a link belongs to.
export function platformOf(url: string): Platform {
  try { const host = new URL(url).hostname; return hosts.find(([, re]) => re.test(host))?.[0] ?? "web"; } catch { return "web"; }
}

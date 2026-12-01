import type { MetadataRoute } from "next";
import { siteUrl } from "../lib/site";

// The admin pages are kept out of search by headers, so their address is not listed here.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/checkout" }, sitemap: `${siteUrl}/sitemap.xml` };
}

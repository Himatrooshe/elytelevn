// The public address of the website. Set SITE_URL once you connect your own domain.
export const siteUrl = process.env.SITE_URL?.replace(/\/$/, "")
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

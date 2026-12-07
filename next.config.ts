import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { remotePatterns: [{ protocol: "https", hostname: "ik.imagekit.io" }] },
  async headers() {
    const security = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "same-origin" },
    ];
    return [
      { source: "/:path*", headers: security },
      // The admin is kept out of search, but product photos stored under /11/media may still appear in Google Images.
      { source: "/11", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/11/:path((?!media/).*)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;

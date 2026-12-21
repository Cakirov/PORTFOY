import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server be reached from a phone/other device on the same
  // network (e.g. over Tailscale) — Next.js blocks cross-origin requests to
  // dev-only assets by default, matched by hostname only (no port needed).
  allowedDevOrigins: ["100.110.230.41"],
  async headers() {
    const headers = [
      { key: "Cache-Control", value: "private, no-store" },
      { key: "Vercel-CDN-Cache-Control", value: "no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
    ];
    return ["/admin/:path*", "/yonetim-giris", "/parola-yenile"].map((source) => ({ source, headers }));
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5250";
const demoMode =
  process.env.NEXT_PUBLIC_DEMO_MODE ?? (process.env.VERCEL ? "true" : "false");

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_DEMO_MODE: demoMode,
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5250",
        pathname: "/images/**",
      },
      {
        protocol: "https",
        hostname: "localhost",
        port: "7002",
        pathname: "/images/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${apiBase}/:path*`,
      },
    ];
  },
};

export default nextConfig;

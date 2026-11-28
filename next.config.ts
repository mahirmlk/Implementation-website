import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep module resolution inside this repo despite unrelated parent lockfiles.
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

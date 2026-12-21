import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Builds a self-contained server in .next/standalone, which the Dockerfile runs on Cloud Run.
  output: "standalone",
};

export default nextConfig;

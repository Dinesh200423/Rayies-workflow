import type { NextConfig } from "next";

// GitHub Pages serves the site under /<repository-name>. The deploy workflow passes that path in.
// It is empty for local development, so localhost and the tests run at the root.
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
};

export default nextConfig;

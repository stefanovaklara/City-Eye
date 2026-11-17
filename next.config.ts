import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Report photos are resized in the browser, but allow up to 5 MB originals plus form overhead.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;

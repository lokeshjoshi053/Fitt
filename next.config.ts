import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["pg"],
  experimental: {
    // Compressed photos are ~150 KB; JSON imports can be a few MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default config;

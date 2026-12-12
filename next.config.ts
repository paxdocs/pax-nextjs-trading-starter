import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The PredictAsiaX SDK and your API key are used only on the server.
  serverExternalPackages: ["@predictasiax/api"],
  poweredByHeader: false,
};

export default nextConfig;

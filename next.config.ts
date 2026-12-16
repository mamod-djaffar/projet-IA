import type { NextConfig } from "next";

const standalone = process.env.NOVA_BUILD_STANDALONE === "1";
const nextConfig: NextConfig = {
  ...(standalone ? { output: "standalone", outputFileTracingRoot: process.cwd() } : {}),
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["127.0.0.1"],
  logging: { incomingRequests: { ignore: [/^\/interne\/demandes(?:[/?]|$)/, /^\/connexion\/mot-de-passe(?:[/?]|$)/] } },
  async headers() {
    return [{
      source: "/connexion/mot-de-passe",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
      ],
    }];
  },
  turbopack: {
    ...(standalone ? { root: process.cwd() } : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

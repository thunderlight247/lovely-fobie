import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Bridal moved from Makeup into its own category.
      { source: "/services/makeup/bridal-package", destination: "/services/bridal", permanent: true },
    ];
  },
};

export default async function config(phase: string): Promise<NextConfig> {
  // Gives `next dev` a local copy of the Cloudflare bindings (D1, R2).
  // Only in dev: production builds must not start the simulator.
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    const { initOpenNextCloudflareForDev } = await import("@opennextjs/cloudflare");
    await initOpenNextCloudflareForDev();
  }
  return nextConfig;
}

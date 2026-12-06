import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {};

export default async function config(phase: string): Promise<NextConfig> {
  // Gives `next dev` a local copy of the Cloudflare bindings (D1, R2).
  // Only in dev: production builds (Vercel or Cloudflare) must not start the simulator.
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    const { initOpenNextCloudflareForDev } = await import("@opennextjs/cloudflare");
    await initOpenNextCloudflareForDev();
  }
  return nextConfig;
}

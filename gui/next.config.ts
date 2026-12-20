import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the phone on the LAN to use the dev server's HMR/resources.
  allowedDevOrigins: ["192.168.0.100"],
  // Don't generate AGENTS.md / upgrade notes on every dev start.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;

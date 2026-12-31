import type { NextConfig } from 'next';
const config: NextConfig = {
  env: { NEXT_PUBLIC_COMMUNITY_HOSTED: 'true' },
  serverExternalPackages: ['sharp', 'playwright-core', 'pg'],
  experimental: { cpus: 1 },
  devIndicators: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  trailingSlash: true,
};
export default config;

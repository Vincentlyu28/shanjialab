import type { NextConfig } from 'next';
const config: NextConfig = {
  output: 'export',
  experimental: {cpus: 3},
  devIndicators: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  trailingSlash: true,
};
export default config;

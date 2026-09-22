import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@apnaspace/ui', '@apnaspace/validation'],
};

export default nextConfig;

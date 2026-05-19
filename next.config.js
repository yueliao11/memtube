/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  transpilePackages: [
    '@mysten/dapp-kit',
    '@mysten/sui',
    '@mysten/bcs',
    '@mysten/utils',
    '@mysten/wallet-standard',
    '@mysten/window-wallet-core',
    '@tanstack/react-query',
  ],
};

module.exports = nextConfig;

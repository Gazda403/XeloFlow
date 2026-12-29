import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ['192.168.100.77', 'localhost'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

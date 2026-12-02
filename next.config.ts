import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // Returning to a page within 30s renders it from the client cache instead of waiting on the server.
    // Server actions call revalidatePath, which clears this cache, so edits still show at once.
    staleTimes: { dynamic: 30 },
  },
  // There is no public site. The proxy sends signed-out visitors on to /login.
  async redirects() {
    return [
      { source: '/', destination: '/dashboard', permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;

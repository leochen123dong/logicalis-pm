/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@logicalis/shared-types',
    '@logicalis/ui',
  ],
  output: 'standalone',
  experimental: {
    typedRoutes: false,
  },
  // The portal is a separate origin (subdomain) from the staff web. CORS
  // is handled at the API layer; here we just make sure Clerk's third-party
  // scripts are allowed to render.
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;

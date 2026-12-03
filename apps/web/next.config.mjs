const API_URL = process.env.API_URL || 'http://localhost:4000';

const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  transpilePackages: ['@santa/shared'],
  // Фронт ходит на /api и /media своего домена, Next проксирует их в Express
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/:path*` },
      { source: '/media/:path*', destination: `${API_URL}/media/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      // приватные разделы — дополнительно к meta robots
      { source: '/admin', headers: noindex },
      { source: '/:locale(hy|ru|en)/checkout/:slug', headers: noindex },
      { source: '/:locale(hy|ru|en)/orders/:slug', headers: noindex },
      // OG-картинки и иконки — кэш на неделю
      { source: '/og/:file', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      { source: '/icons/:file', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ];
  },
};

export default nextConfig;

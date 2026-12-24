import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./shared/i18n/request.ts');

const VIDEO_CACHE_CONTROL = 'public, max-age=604800, stale-while-revalidate=86400';

const SERVICE_WORKER_CACHE_CONTROL = 'no-cache, no-store, must-revalidate';

const apiProxyTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  output: 'standalone',
  async headers() {
    return [
      {
        source: '/videos/:path*',
        headers: [{ key: 'Cache-Control', value: VIDEO_CACHE_CONTROL }],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: SERVICE_WORKER_CACHE_CONTROL },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiProxyTarget}/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);

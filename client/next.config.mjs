import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

// Server-side only (never exposed to the browser) — the real backend this
// app proxies /api/* to. Client code always calls the relative /api path
// (see shared/api/client.ts); Next.js forwards it to this URL here, on the
// server, so the browser never makes a cross-origin request to the API at
// all — auth cookies end up scoped to this app's own domain.
const VIDEO_CACHE_CONTROL = 'public, max-age=604800, stale-while-revalidate=86400';

const SERVICE_WORKER_CACHE_CONTROL = 'no-cache, no-store, must-revalidate';

const apiProxyTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  agentRules: false,
  // Docker runtime ships only .next/standalone (server.js + the traced
  // subset of node_modules) instead of the full node_modules tree.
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

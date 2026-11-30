import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // app.swipas.com is only the web app: the website's pages open on www.swipas.com instead.
  async redirects() {
    return [{
      source: '/:path((?!api/|web-app/|assets/|fonts/|_next/|favicon\\.ico|apple-icon\\.png).+)',
      has: [{ type: 'host', value: 'app.swipas.com' }],
      destination: 'https://www.swipas.com/:path',
      permanent: false,
    }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // app.swipas.com: Swipas on a computer, with real accounts (built from app-src/ into public/web-app).
        { source: '/', has: [{ type: 'host', value: 'app.swipas.com' }], destination: '/web-app/index.html' },
      ],
      afterFiles: [
        // swipas.com/app → the web app (built from app-src/ by scripts/build-app.mjs).
        { source: '/app', destination: '/app/index.html' },
        // The installed phone app (real accounts) loads from here; see mobile/capacitor.config.json.
        { source: '/app-live', destination: '/app-live/index.html' },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;

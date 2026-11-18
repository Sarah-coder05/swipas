import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return {
      beforeFiles: [
        // app.swipas.com opens the web app directly.
        { source: '/', has: [{ type: 'host', value: 'app.swipas.com' }], destination: '/app/index.html' },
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

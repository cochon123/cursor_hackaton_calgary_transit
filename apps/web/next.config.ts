import type { NextConfig } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // Keep dev watcher scoped — monorepo GTFS/data dirs exhaust inotify limits with Turbopack.
  webpack: (config, { dev }) => {
    if (dev) {
      // Polling avoids ENOSPC when inotify watches are exhausted (common with Cursor + monorepos).
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
        ignored: [
          "**/node_modules/**",
          "**/.git/**",
          "**/.next/**",
          "**/data/**",
          "../../data/**",
          "../../packages/**",
          "../../.venv/**",
        ],
      };
    }
    return config;
  },
  transpilePackages: [
    "maplibre-gl",
    "@deck.gl/core",
    "@deck.gl/layers",
    "@deck.gl/react",
    "@deck.gl/mapbox",
    "@deck.gl/aggregation-layers",
    "@vis.gl/react-maplibre",
  ],
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_URL}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;

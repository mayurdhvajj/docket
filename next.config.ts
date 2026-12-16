import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The public demo was retired; old links land on the homepage.
  async redirects() {
    return [
      { source: "/dashboard", destination: "/product", permanent: false },
      { source: "/dashboard/:path*", destination: "/product", permanent: false },
      { source: "/q/:token", destination: "/", permanent: false },
      // Self sign-up is paused until onboarding is ready: send people to the waitlist.
      { source: "/signup", destination: "/waitlist", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

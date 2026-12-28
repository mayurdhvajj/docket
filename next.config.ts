import type { NextConfig } from "next";
import { HOME_SECTIONS, LANGS, LOOK_COOKIE } from "./src/lib/tr";

// People who picked the classic homepage get it again, at the section they asked for. The switch on the page sets the cookie.
// Only for pages opened in full: links inside the site (they ask with an rsc header) choose for themselves, in SiteLink.tsx.
const classic = [{ type: "cookie" as const, key: LOOK_COOKIE, value: "classic" }];
const inside = [{ type: "header" as const, key: "rsc" }];
const langs = `:lang(${Object.keys(LANGS).filter((l) => l !== "en").join("|")})`, sections = `:at(${HOME_SECTIONS.join("|")})`;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The styles come inside the page, so a phone on a slow line doesn't wait for a second file before it can show anything.
  experimental: { inlineCss: true },
  // "npm run dev" only: lets a phone on the same Wi-Fi or hotspot open the site by this computer's address. Without it the page comes, but none of its scripts do.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`)],
  async redirects() {
    return [
      // This page of the docs is gone.
      { source: "/developers/email", destination: "/developers", permanent: false },
      // Self sign-up is paused until onboarding is ready: send people to the waitlist.
      { source: "/signup", destination: "/waitlist", permanent: false },
      { source: "/", has: classic, missing: inside, destination: "/classic", permanent: false },
      { source: `/${sections}`, has: classic, missing: inside, destination: "/classic?at=:at", permanent: false },
      { source: `/${langs}`, has: classic, missing: inside, destination: "/:lang/classic", permanent: false },
      { source: `/${langs}/${sections}`, has: classic, missing: inside, destination: "/:lang/classic?at=:at", permanent: false },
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

import type { MetadataRoute } from "next";

// The API isn't for search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api" } };
}

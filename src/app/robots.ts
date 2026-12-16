import type { MetadataRoute } from "next";

// The owner login, owner app and API aren't for search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/login", "/app", "/api", "/quote"] } };
}

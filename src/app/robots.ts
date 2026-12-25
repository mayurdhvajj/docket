import type { MetadataRoute } from "next";

// The API and the app itself aren't for search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api", "/dashboard", "/orders", "/ask", "/shop", "/rules", "/quotes", "/q/", "/inbox", "/login", "/setup", "/demo/play", "/email"] } };
}

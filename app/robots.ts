import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://cityeye-mk.vercel.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Personal and admin pages stay out of search results.
      disallow: ["/admin", "/profile", "/my-reports", "/notifications", "/login", "/signup", "/forgot-password", "/auth", "/offline", "/version", "/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

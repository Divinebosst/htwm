import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Search engines may read every public page but not the admin area or the API. (Cart and checkout pages carry their own noindex tag.) */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}

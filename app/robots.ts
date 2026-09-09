import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/debug/", "/sandbox/"],
      },
    ],
    sitemap: "https://TODO(gradpath-domain).com/sitemap.xml",
  };
}

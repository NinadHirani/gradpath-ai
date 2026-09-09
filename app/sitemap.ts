import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://TODO(gradpath-domain).com";
  const routes = [
    "",
    "/about",
    "/pricing",
    "/case-studies",
    "/faq",
    "/privacy-policy",
    "/contact",
    "/thank-you",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));
}

import type { MetadataRoute } from "next";
import { getServerEnv } from "@/lib/env";
import { SEO_LANDING_PAGES } from "@/lib/seo-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const coreRoutes = [
    "",
    "/pricing",
    "/docs",
    "/resources",
    "/demo",
    "/privacy",
    "/terms",
    "/acceptable-use",
    "/report-abuse",
  ];

  const seoRoutes = SEO_LANDING_PAGES.map((page) => `/${page.slug}`);

  return [...coreRoutes, ...seoRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: "weekly",
    priority: route === "" ? 1 : seoRoutes.includes(route) ? 0.8 : 0.7,
  }));
}

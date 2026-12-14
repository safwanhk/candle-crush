import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://castoria.app";
  const routes = [
    "",
    "/building",
    "/characters",
    "/couples",
    "/clash",
    "/community",
    "/news",
    "/rules",
    "/enter",
    "/building/confessional",
    "/building/observatory",
    "/building/rooftop",
  ];

  return routes.map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" || path === "/building" ? "daily" : "weekly",
    priority: path === "" || path === "/building" ? 1 : 0.7,
  }));
}

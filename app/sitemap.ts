import type { MetadataRoute } from "next";
import { getAllBlogs } from "@/lib/blogs";
import { getAllProjects } from "@/lib/projects";

const site = "https://haume.me";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site },
    { url: `${site}/blog` },
    { url: `${site}/works` },
    ...getAllBlogs().map((blog) => ({
      url: `${site}/blog/${blog.slug}`,
      lastModified: blog.updated,
    })),
    ...getAllProjects().map((project) => ({
      url: `${site}/works/${project.id}`,
      lastModified: project.updated,
    })),
  ];
}

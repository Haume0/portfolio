import type { MetadataRoute } from "next";
import { getAllBlogs } from "@/lib/blogs";
import { getWorks } from "@/lib/works";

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
    // işlerde güncellenme tarihi tutulmuyor (lib/works.ts); lastModified yok
    ...getWorks().map((work) => ({ url: `${site}/works/${work.slug}` })),
  ];
}

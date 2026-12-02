import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProjects, getProject } from "@/lib/projects";
import Works from "../page";

export function generateStaticParams() {
  return getAllProjects().map((project) => ({ id: project.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const project = getProject((await params).id);
  if (!project) return {};

  return {
    title: project.title,
    description: project.description,
    alternates: { canonical: `/works/${project.id}` },
    openGraph: {
      title: project.title,
      description: project.description,
      url: `/works/${project.id}`,
      images: [project.image],
    },
  };
}

// Ayrı bir proje sayfası yok: works listesi render edilir, WorksIndex pathname'den
// projeyi bulup önizleme modalını açık başlatır.
export default async function WorkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!getProject(id)) {
    notFound();
  }

  return <Works />;
}

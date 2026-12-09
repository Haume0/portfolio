import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWork, getWorks } from "@/lib/works";
import Works from "../page";

export function generateStaticParams() {
  return getWorks().map((work) => ({ slug: work.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const work = getWork((await params).slug);
  if (!work?.published) return {};

  return {
    title: work.name.en,
    description: work.desc.en,
    alternates: { canonical: `/works/${work.slug}` },
    openGraph: {
      title: work.name.en,
      description: work.desc.en,
      url: `/works/${work.slug}`,
      images: [work.image],
    },
  };
}

// Ayrı bir iş sayfası yok: works listesi render edilir, WorksIndex pathname'den işi bulup showcase modalını açık başlatır
// (components/works/showcase.tsx). Modal sayfada tıklanınca da bu URL'e pushState ile geçer.
export default async function WorkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  // taslaklar yalnızca editörde görünür
  if (!getWork((await params).slug)?.published) notFound();

  return <Works />;
}

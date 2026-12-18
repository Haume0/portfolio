import { notFound } from "next/navigation";

import { getWork } from "@/lib/works";

import WorkForm from "./form";

export default async function EditWork({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // taslaklar da düzenlenir; getWork yayın durumuna bakmaz
  const work = getWork(slug);
  if (!work) notFound();

  // showcase'in zemini gibi koyu: iş sitede nasıl görünecekse öyle hazırlanır
  return (
    <section className="bg-dark p-4 sm:p-6 md:p-8 rounded-3xl">
      {/* neden key: slug değişince sayfa yeni adrese gider; form eski işin alanlarını taşımasın */}
      <WorkForm key={work.slug} work={work} />
    </section>
  );
}

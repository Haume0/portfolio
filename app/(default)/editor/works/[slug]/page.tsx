import { notFound } from "next/navigation";

import Footer from "@/layouts/footer";
import Header from "@/layouts/header";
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

  return (
    <>
      <div className="p-4 space-y-6 sm:p-6 md:p-8">
        <div className="bg-main p-4 sm:p-6 md:p-8 z-50 flex flex-col rounded-3xl w-full relative">
          <Header hideStar />
        </div>
        {/* showcase'in zemini gibi koyu: iş sitede nasıl görünecekse öyle hazırlanır */}
        <section className="bg-dark p-4 sm:p-6 md:p-8 rounded-3xl">
          {/* neden key: slug değişince sayfa yeni adrese gider; form eski işin alanlarını taşımasın */}
          <WorkForm key={work.slug} work={work} />
        </section>
      </div>
      <Footer />
    </>
  );
}

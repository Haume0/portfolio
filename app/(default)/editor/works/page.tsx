import Link from "next/link";

import Footer from "@/layouts/footer";
import Header from "@/layouts/header";
import { getWorks } from "@/lib/works";

import { openDraftProject } from "./action";
import WorkToggles from "./toggles";

export default function WorksEditor() {
  const works = getWorks({ includeDrafts: true });

  return (
    <>
      <div className="p-4 space-y-6 sm:p-6 md:p-8">
        <div className="bg-main p-4 sm:p-6 md:p-8 z-50 flex flex-col rounded-3xl w-full relative">
          <Header hideStar />
        </div>

        <section className="bg-works overflow-hidden p-4 sm:p-6 md:p-8 flex flex-col rounded-3xl size-full gap-8">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-end sm:justify-between w-full">
            <span>
              <h1 className="font-extrabold text-5xl sm:text-7xl lg:text-8xl">
                Works Editor
              </h1>
              <p className="font-light text-lg sm:text-xl max-w-3xl mt-2">
                Projeleri Behance'teki gibi sunum olarak hazırla. Yeni proje
                untitled-project taslağı olarak açılır; görselleri hemen
                ekleyebilirsin, gerçek slug'ı verip kaydedince klasör o adla
                taşınır. ✦
              </p>
            </span>
            <form action={openDraftProject} className="shrink-0">
              <button
                type="submit"
                className="main-button bg-dark! hover:bg-white! hover:text-black! w-full! sm:w-max!"
              >
                Yeni Proje
              </button>
            </form>
          </div>

          {works.length ? (
            <ol>
              {works.map((work) => (
                <li
                  key={work.slug}
                  className="grid gap-4 border-t border-white/20 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <Link
                    href={`/editor/works/${work.slug}`}
                    className="group grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-5 sm:grid-cols-[6rem_9rem_minmax(0,1fr)]"
                  >
                    {/* liste bu tarihe göre, en yeni üstte sıralı */}
                    <span className="hidden font-mono text-sm text-milk/70 tabular-nums sm:block">
                      {work.createdAt.slice(0, 10) || "Tarih yok"}
                    </span>
                    <span className="relative aspect-[1400/1094] overflow-hidden rounded-2xl bg-dark">
                      {/* taslağın kapağı henüz olmayabilir */}
                      {work.image && (
                        <img
                          src={work.image}
                          alt=""
                          className="absolute inset-0 size-full object-cover object-top-left"
                        />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-extrabold text-2xl sm:text-3xl leading-tight ease-smooth duration-300 group-hover:text-dark">
                        {work.name.en || work.slug}
                      </span>
                      <span className="mt-1 block truncate text-sm sm:text-base text-milk/70">
                        {work.kind.en || "Tür yok"} · /{work.slug}
                      </span>
                    </span>
                  </Link>
                  <WorkToggles work={work} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="border-t border-white/20 pt-6 font-light text-lg">
              Henüz proje yok.
            </p>
          )}
        </section>
      </div>

      <Footer />
    </>
  );
}

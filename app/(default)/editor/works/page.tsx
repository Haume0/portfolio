import Footer from "@/layouts/footer";
import Header from "@/layouts/header";
import { getWorks } from "@/lib/works";
import Link from "next/link";

import { openDraftProject, toggleWorkFlag } from "./action";
import ProjectForm from "./form";
import DeleteProjectButton from "./delete-button";

export default async function WorksEditor(props: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const projects = getWorks({ includeDrafts: true });
  const searchParams = await props.searchParams;
  const editId =
    typeof searchParams.edit === "string" ? searchParams.edit : undefined;
  const selectedProject = editId
    ? projects.find((project) => project.slug === editId)
    : undefined;

  return (
    <>
      <div className="p-4 space-y-6 sm:p-6 md:p-8">
        <div className="bg-main p-4 sm:p-6 md:p-8 z-50 flex flex-col rounded-3xl w-full relative">
          <Header hideStar />
        </div>

        <section className="bg-works overflow-hidden p-4 sm:p-6 md:p-8 flex flex-col rounded-3xl size-full gap-8">
          <div className="flex flex-col sm:flex-row gap-4 sm:justify-between w-full">
            <span>
              <h1 className="font-extrabold text-5xl sm:text-7xl lg:text-8xl">
                {selectedProject ? "Project Edit" : "Works Editor"}
              </h1>
              <p className="font-medium text-lg sm:text-xl mt-2">
                {selectedProject
                  ? `${selectedProject.name.en || selectedProject.slug} projesini düzenliyorsun. ✦`
                  : "Yeni projeyi taslak olarak aç, hazır olunca yayına al. ✦"}
              </p>
              <p className="font-light text-lg sm:text-xl max-w-3xl mt-2">
                Yeni proje untitled-project taslağı olarak açılır; görselleri
                hemen ekleyebilirsin. Gerçek slug'ı verip kaydedince klasör o
                adla taşınır. Notion export'u da aynı formdan içeri alınır.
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
          {editId && !selectedProject && (
            <p className="font-light text-lg md:text-xl rounded-2xl bg-dark py-3 px-4">
              Düzenlenecek proje bulunamadı.
            </p>
          )}
          {selectedProject && (
            <ProjectForm key={selectedProject.slug} project={selectedProject} />
          )}
        </section>

        <section className="bg-grey overflow-hidden p-4 sm:p-6 md:p-8 flex flex-col rounded-3xl size-full gap-8">
          <div className="flex flex-col sm:flex-row gap-4 sm:justify-between w-full">
            <span>
              <h1 className="font-extrabold text-5xl sm:text-7xl lg:text-8xl">
                Projeler
              </h1>
              <p className="font-light text-lg sm:text-xl max-w-3xl mt-2">
                public/works altındaki statik projeleri yönet.
              </p>
            </span>
            <span className="main-button bg-dark! hover:bg-white! hover:text-black!">
              {projects.length} Proje
            </span>
          </div>

          {projects.length > 0 ? (
            <ul className="flex flex-col gap-4">
              {projects.map((project) => (
                <li
                  key={project.slug}
                  className="bg-dark rounded-3xl p-4 sm:p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <span className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <a
                      href={`/editor/works?edit=${project.slug}`}
                      className="relative flex size-32 shrink-0 overflow-hidden rounded-3xl bg-body sm:size-40"
                    >
                      {/* Taslağın kart görseli henüz olmayabilir. */}
                      {project.image ? (
                        <img
                          src={project.image}
                          alt={project.name.en}
                          className="size-full object-cover object-top-left"
                        />
                      ) : (
                        <span className="m-auto px-4 text-center font-light text-white/40">
                          Görsel yok
                        </span>
                      )}
                    </a>

                    <span className="flex flex-col gap-2">
                      <span className="flex flex-wrap gap-2 items-center">
                        <span
                          className={`font-light text-sm md:text-base rounded-full py-0.5 px-2 ${
                            project.published
                              ? "bg-works"
                              : "bg-body text-white/60"
                          }`}
                        >
                          {project.published ? "Yayında" : "Taslak"}
                        </span>
                        {project.featured && (
                          <span className="font-light text-sm md:text-base rounded-full bg-main py-0.5 px-2">
                            Öne çıkan
                          </span>
                        )}
                        <span className="font-light text-sm md:text-base rounded-full bg-body py-0.5 px-2 text-white/60">
                          {project.slug}
                        </span>
                        {project.kind.en && (
                          <span className="font-light text-sm md:text-base rounded-full bg-body py-0.5 px-2 text-white/60">
                            {project.kind.en}
                          </span>
                        )}
                      </span>
                      <Link
                        href={`/editor/works?edit=${project.slug}`}
                        className="font-extrabold text-3xl sm:text-5xl hover:text-white/60 ease-smooth duration-300"
                      >
                        {project.name.en || project.slug}
                      </Link>
                      <p className="font-light text-lg md:text-xl text-white/60 line-clamp-2 max-w-4xl">
                        {project.desc.en}
                      </p>
                    </span>
                  </span>

                  <span className="flex flex-col sm:flex-row lg:flex-col gap-2 lg:items-end">
                    <Link
                      href={`/editor/works?edit=${project.slug}`}
                      className="main-button w-full! sm:w-max!"
                    >
                      Düzenle
                    </Link>

                    {(
                      [
                        ["featured", project.featured, "Öne Çıkarma", "Öne Çıkar"],
                        ["published", project.published, "Yayından Kaldır", "Yayına Al"],
                      ] as const
                    ).map(([flag, on, offLabel, onLabel]) => (
                      <form key={flag} action={toggleWorkFlag}>
                        <input type="hidden" name="id" value={project.slug} />
                        <input type="hidden" name="flag" value={flag} />
                        <input type="hidden" name="value" value={on ? "false" : "true"} />
                        <button
                          type="submit"
                          className="main-button w-full! sm:w-max!"
                        >
                          {on ? offLabel : onLabel}
                        </button>
                      </form>
                    ))}

                    <DeleteProjectButton
                      id={project.slug}
                      title={project.name.en || project.slug}
                    />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="bg-dark rounded-3xl p-4 sm:p-6">
              <h2 className="font-extrabold text-3xl sm:text-5xl">
                Henüz proje yok
              </h2>
              <p className="font-light text-lg md:text-xl mt-2 text-white/60">
                İlk projeni eklediğinde burada listelenecek.
              </p>
            </div>
          )}
        </section>
      </div>

      <Footer />
    </>
  );
}

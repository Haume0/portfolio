"use client";

import { startTransition, useActionState, useState } from "react";

import MarkdownEditor from "@/components/markdown-editor";
import type { Locale, Work } from "@/lib/works";

import { uploadAsset } from "../assets";
import { updateProject } from "./action";

// Metin alanı iki kutu: EN (yayın için zorunlu) ve TR (isteğe bağlı). TR boş kalırsa iş tek dilli kaydedilir
// (lib/works.ts); site şimdilik yalnızca EN gösteriyor.
function TextFields(props: {
  name: string;
  label: string;
  value: Work["name"];
  span?: boolean;
}) {
  return (["en", "tr"] as Locale[]).map((locale) => (
    <input
      key={locale}
      name={`${props.name}.${locale}`}
      aria-label={`${props.label} (${locale.toUpperCase()})`}
      placeholder={
        locale === "en" ? props.label : `${props.label} (TR, isteğe bağlı)`
      }
      defaultValue={props.value[locale]}
      className={`text-field ${props.span ? "md:col-span-2" : ""} ${locale === "tr" ? "text-white/70" : ""}`}
    />
  ));
}

// Her zaman var olan bir projeyi düzenler; yeni proje "Yeni Proje" ile açılan untitled-project taslağıdır.
export default function ProjectForm({
  project,
}: {
  project: Work & { content: string };
}) {
  const [imageName, setImageName] = useState<string | null>(null);
  // kapağın 1400px genişlikteki yüksekliği; yeni kapak seçilince tarayıcıda ölçülür
  const [height, setHeight] = useState(project.height);
  const [notionName, setNotionName] = useState<string | null>(null);
  const [state, action, pending] = useActionState(updateProject, null);

  return (
    <form
      // Neden: action prop'u her gönderimden sonra formu sıfırlıyor; yayına alma reddedildiğinde doldurulan
      // alanlar ve seçilen dosyalar kaybolmasın diye gönderim elle yapılır.
      onSubmit={(event) => {
        event.preventDefault();
        const formdata = new FormData(event.currentTarget);
        startTransition(() => action(formdata));
      }}
      className="bg-dark rounded-4xl p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      <div className="md:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <span>
          <h2 className="font-extrabold text-4xl sm:text-6xl">Project Edit</h2>
          <p className="font-light text-lg md:text-xl text-white/60 mt-1">
            Kart bilgilerini, slug'ı ve markdown içeriğini güncelle. Taslak
            eksik alanlarla kaydedilebilir; yayına almak için EN alanları ve
            kapak gerekli, TR isteğe bağlı.
          </p>
        </span>
      </div>

      <input type="hidden" name="originalId" value={project.slug} />
      <input type="hidden" name="height" value={height} />

      <input
        name="id"
        required
        aria-label="Slug"
        placeholder="project-slug"
        defaultValue={project.slug}
        className="text-field"
      />
      <input
        name="url"
        aria-label="Proje adresi"
        placeholder="https://... (canlı site ya da Behance, isteğe bağlı)"
        defaultValue={project.url}
        className="text-field"
      />
      <TextFields name="name" label="Project name" value={project.name} />
      <TextFields name="kind" label="Kind, örn: Web Design" value={project.kind} />
      <TextFields
        name="desc"
        label="Card description"
        value={project.desc}
        span
      />
      <label className="text-field justify-between! gap-4">
        <span className="text-white/60 shrink-0">Tarih</span>
        {/* neden yalnızca gün: dosyadaki saat, gün değişmedikçe korunur (action.ts) */}
        <input
          type="date"
          name="createdAt"
          defaultValue={project.createdAt.slice(0, 10)}
          className="bg-transparent outline-hidden text-right"
        />
      </label>
      <label className="text-field justify-between! gap-4">
        <span className="text-white/60 shrink-0">Görseller arası boşluk</span>
        <span className="flex items-center gap-1">
          <input
            type="number"
            name="gap"
            min={0}
            defaultValue={project.gap}
            className="w-20 bg-transparent outline-hidden text-right tabular-nums"
          />
          <small className="text-white/60">px</small>
        </span>
      </label>

      <label className="group cursor-pointer rounded-3xl bg-body p-4 sm:p-6 flex flex-col gap-4 ease-smooth duration-300">
        <span className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <span>
            <h2 className="font-extrabold text-3xl sm:text-5xl">Card Image</h2>
            <p className="font-light text-lg md:text-xl text-white/60">
              Yeni görsel seçmezsen mevcut kart görseli korunur.
            </p>
          </span>
          <span className="main-button bg-white! text-black! group-hover:bg-works! group-hover:text-white!">
            Görsel Seç
          </span>
        </span>
        <span className="font-light text-base md:text-lg rounded-2xl bg-dark py-2 px-4 text-white/70">
          {imageName || project.image || "Henüz görsel seçilmedi"}
        </span>
        <input
          type="file"
          className="sr-only"
          name="image"
          accept="image/*"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            setImageName(file?.name || null);
            if (!file) return;
            // neden: kartlar ve showcase kapağın yerini oranından ayırır; sunucuda görsel okuyucu yok, oran burada ölçülür
            const bitmap = await createImageBitmap(file);
            setHeight(Math.round((1400 * bitmap.height) / bitmap.width));
            bitmap.close();
          }}
        />
      </label>

      <label className="group cursor-pointer rounded-3xl bg-body p-4 sm:p-6 flex flex-col gap-4 ease-smooth duration-300">
        <span className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <span>
            <h2 className="font-extrabold text-3xl sm:text-5xl">Notion Zip</h2>
            <p className="font-light text-lg md:text-xl text-white/60">
              Seçilirse markdown ve assets yeniden yazılır.
            </p>
          </span>
          <span className="main-button bg-white! text-black! group-hover:bg-works! group-hover:text-white!">
            Zip Seç
          </span>
        </span>
        <span className="font-light text-base md:text-lg rounded-2xl bg-dark py-2 px-4 text-white/70">
          {notionName || "Henüz zip seçilmedi"}
        </span>
        <input
          type="file"
          className="sr-only"
          name="notion"
          accept=".zip"
          onChange={(event) => {
            setNotionName(event.target.files?.[0]?.name || null);
          }}
        />
      </label>

      <div className="md:col-span-2 flex flex-col gap-3">
        <span>
          <h2 className="font-extrabold text-3xl sm:text-5xl">
            Markdown Content
          </h2>
          <p className="font-light text-lg md:text-xl text-white/60">
            Zip seçersen bu içerik zip içindeki markdown ile ezilir.
          </p>
        </span>
        {/* Neden: Sitedeki works detayı gibi tam genişlik ve tam genişlik görseller; iç boşluk editör kutusundan gelir. */}
        <article className="[&_.ProseMirror]:max-w-none [&_img]:w-full">
          <MarkdownEditor
            name="content"
            markdown={project.content}
            upload={uploadAsset.bind(null, "works", project.slug)}
          />
        </article>
      </div>

      {(
        [
          ["featured", "Öne çıkan (ana sayfada görünür)", project.featured],
          ["published", "Yayında", project.published],
        ] as const
      ).map(([name, label, checked]) => (
        <label
          key={name}
          className="font-light text-lg md:text-xl rounded-2xl bg-body py-3 px-4 flex gap-3 items-center"
        >
          <input
            type="checkbox"
            name={name}
            value="true"
            defaultChecked={checked}
            className="size-5 accent-white"
          />
          {label}
        </label>
      ))}

      <div className="flex md:col-span-2 justify-end">
        <button
          type="submit"
          disabled={pending}
          className="main-button w-full! disabled:pointer-events-none disabled:opacity-60 sm:w-max!"
        >
          {pending ? "Kaydediliyor" : "Projeyi Güncelle"}
        </button>
      </div>

      {state && (
        <p className="font-light text-lg md:text-xl rounded-2xl bg-works py-3 px-4 md:col-span-2">
          {state}
        </p>
      )}
    </form>
  );
}

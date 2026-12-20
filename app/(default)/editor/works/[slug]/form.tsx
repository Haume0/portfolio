"use client";

import { Icon } from "@iconify/react";
import Link from "next/link";
import {
  Fragment,
  startTransition,
  useActionState,
  useState,
  useTransition,
} from "react";

import MarkdownEditor from "@/components/markdown-editor";
import type { Locale, Text, Work } from "@/lib/works";

import { uploadAsset } from "../../assets";
import { deleteProject, updateProject } from "../action";

const locales: Locale[] = ["en", "tr"];

// İş metinleri EN (varsayılan, yayın için zorunlu) ve TR (isteğe bağlı) olarak alt alta durur; boş dilde diğer dilin
// metni gri yer tutucu olur. TR boş kalırsa iş tek dilli kaydedilir (lib/works.ts).
const tag = "w-6 shrink-0 font-mono text-xs tracking-widest text-milk/40";
// ayarlar panelinin satırı: başlık üstte, alan altta, satırlar ince çizgiyle ayrılır
const row = "grid gap-3 border-t border-white/10 py-5";
const rowTitle = "font-bold text-lg";
const field =
  "h-11 w-full min-w-0 rounded-xl bg-dark px-3.5 text-base text-white outline-hidden ease-in-out duration-200 focus:bg-white focus:text-black placeholder:text-white/30";
const fieldLabel = "mb-1.5 block text-sm text-milk/60";

// başlıktaki bölüm ayırıcısı; art arda dört EN/TR satırında hangisinin ad hangisinin açıklama olduğu karışmasın
function Divider({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-3 font-mono text-xs tracking-widest text-milk/40 uppercase">
      {children}
      <span aria-hidden className="h-px flex-1 bg-white/10" />
    </p>
  );
}

// Behance'teki proje editörünün düzeni (Cubidron sitesindeki editörden): solda iş sitedeki gibi görünür (showcase
// başlığı ve kanvas), sağda yapışkan "Proje ayarları" paneli. neden: künye büyük bir form olarak dururken iş bir sunum
// olarak hazırlanıyor gibi görünmüyordu; içerik showcase'teki kanvasın aynısında, modül boşluğu canlı düzenlenir.
export default function WorkForm({ work }: { work: Work & { content: string } }) {
  const [state, action, pending] = useActionState(updateProject, null);
  const [deleting, startDelete] = useTransition();
  const [cover, setCover] = useState(work.image);
  const [height, setHeight] = useState(work.height);
  // kapağın kadraja alınan noktası, yüzde olarak [x, y]; kayıtta "x% y%" olur (lib/works.ts)
  const [focus, setFocus] = useState(
    () => work.focus.split(" ").map(parseFloat) as [number, number],
  );
  const position = `${focus[0]}% ${focus[1]}%`;
  const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));
  // Sürüklerken kenarlara ve ortaya (0, 50, 100) 4 puan yakınlıkta yapışır; Alt basılıyken yapışmaz.
  // neden: elle sürükleyerek tam ortayı ya da kenarı tutturmak zordu, en sık istenen konumlar bunlar
  const snapPoints = [0, 50, 100];
  const pickFocus = (e: React.PointerEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const axis = (offset: number, size: number) => {
      const value = clamp((offset / size) * 100);
      if (e.altKey) return value;
      return snapPoints.find((point) => Math.abs(point - value) <= 4) ?? value;
    };
    setFocus([
      axis(e.clientX - box.left, box.width),
      axis(e.clientY - box.top, box.height),
    ]);
  };
  const [text, setText] = useState({
    name: work.name,
    kind: work.kind,
    desc: work.desc,
  });
  // kanvasta canlı önizlenir; kaydedilen değer number alanından gider
  const [gap, setGap] = useState(work.gap);
  const [notionName, setNotionName] = useState<string | null>(null);

  const setField = (key: keyof typeof text, locale: Locale, value: string) =>
    setText((s) => ({ ...s, [key]: { ...s[key], [locale]: value } }));
  const other = (value: Text, locale: Locale) =>
    value[locale === "en" ? "tr" : "en"];

  return (
    <form
      // Neden: action prop'u her gönderimden sonra formu sıfırlıyor; yayına alma reddedildiğinde doldurulan
      // alanlar ve seçilen dosyalar kaybolmasın diye gönderim elle yapılır.
      onSubmit={(event) => {
        event.preventDefault();
        const formdata = new FormData(event.currentTarget);
        startTransition(() => action(formdata));
      }}
      className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start"
    >
      <input type="hidden" name="originalId" value={work.slug} />
      <input type="hidden" name="height" value={height} />
      <input type="hidden" name="focus" value={position} />

      {/* sunum: showcase modalındaki sırayla tür, ad, açıklama ve kanvas */}
      <div className="grid min-w-0 gap-6 lg:px-2">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/editor/works"
            className="main-button h-11! sm:h-11! px-4! text-base!"
          >
            <Icon icon="ion:arrow-back" aria-hidden />
            Projeler
          </Link>
          <a
            href={`/works/${work.slug}`}
            target="_blank"
            rel="noreferrer"
            className="main-button h-11! sm:h-11! px-4! text-base!"
          >
            Sitede gör
            <Icon icon="ion:arrow-up-outline" aria-hidden className="rotate-45" />
          </a>
        </div>

        <header className="grid gap-2">
          <Divider>Başlık</Divider>
          {/* tür de yerinde düzenlenir; kısa olduğu için EN ve TR yan yana tek satırda */}
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            {locales.map((locale) => (
              <label key={locale} className="flex items-baseline gap-2">
                <span className={tag}>{locale.toUpperCase()}</span>
                <input
                  name={`kind.${locale}`}
                  aria-label={`Tür (${locale.toUpperCase()})`}
                  value={text.kind[locale]}
                  onChange={(e) => setField("kind", locale, e.target.value)}
                  placeholder={other(text.kind, locale) || "Tür"}
                  className={`field-sizing-content min-w-16 bg-transparent text-base sm:text-lg outline-hidden placeholder:text-white/20 ${locale === "en" ? "text-milk/60" : "text-milk/40"}`}
                />
              </label>
            ))}
          </div>
          {/* ad showcase'teki boyutunda; EN başlık, TR altında küçük */}
          <div className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2">
            {locales.map((locale) => (
              <Fragment key={locale}>
                <span className={tag}>{locale.toUpperCase()}</span>
                {/* neden textarea: uzun ad dar ekranda showcase'teki gibi satır kırsın; tek satırlık input kesiyordu */}
                <textarea
                  name={`name.${locale}`}
                  aria-label={`Ad (${locale.toUpperCase()})`}
                  rows={1}
                  value={text.name[locale]}
                  onChange={(e) => setField("name", locale, e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                  placeholder={other(text.name, locale) || "Project name"}
                  className={`field-sizing-content w-full min-w-0 resize-none bg-transparent font-extrabold leading-[0.95] outline-hidden placeholder:text-white/20 ${locale === "en" ? "text-5xl sm:text-7xl" : "text-2xl sm:text-3xl text-milk/70"}`}
                />
              </Fragment>
            ))}
          </div>
          <div className="mt-4">
            <Divider>Açıklama</Divider>
          </div>
          <div className="grid max-w-[60ch] grid-cols-[1.5rem_minmax(0,1fr)] items-baseline gap-x-2 gap-y-1">
            {locales.map((locale) => (
              <Fragment key={locale}>
                <span className={tag}>{locale.toUpperCase()}</span>
                <textarea
                  name={`desc.${locale}`}
                  aria-label={`Açıklama (${locale.toUpperCase()})`}
                  rows={1}
                  value={text.desc[locale]}
                  onChange={(e) => setField("desc", locale, e.target.value)}
                  // sitede tek paragraf; satır sonu yazılmasın
                  onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                  placeholder={other(text.desc, locale) || "Description"}
                  className={`field-sizing-content w-full min-w-0 resize-none bg-transparent font-light text-lg sm:text-xl lg:text-2xl outline-hidden placeholder:text-white/20 ${locale === "en" ? "text-milk/80" : "text-milk/50"}`}
                />
              </Fragment>
            ))}
          </div>
        </header>

        <MarkdownEditor
          name="content"
          markdown={work.content}
          gap={gap}
          upload={uploadAsset.bind(null, "works", work.slug)}
        />
      </div>

      {/* Proje ayarları: yayın, kapak, stil, adres ve içe aktarma. Kaydet her zaman görünür kalsın diye panel
          yapışkan, uzun gelirse kendi içinde kayar. */}
      <aside className="rounded-3xl bg-body p-6 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
        <div className="grid gap-3 pb-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["featured", "Öne çıkan", work.featured],
                ["published", "Yayında", work.published],
              ] as const
            ).map(([name, label, checked]) => (
              <label key={name} className="relative">
                <input
                  type="checkbox"
                  name={name}
                  value="true"
                  defaultChecked={checked}
                  className="peer absolute size-px opacity-0"
                />
                <span className="inline-flex h-10 cursor-pointer items-center rounded-full bg-dark px-4 ease-in-out duration-200 peer-checked:bg-white peer-checked:font-medium peer-checked:text-black peer-focus-visible:ring-4 peer-focus-visible:ring-works">
                  {label}
                </span>
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={pending}
              className="main-button h-11! sm:h-11! flex-1 text-base! bg-white! text-black! hover:bg-works! hover:text-white! disabled:opacity-60 disabled:cursor-wait"
            >
              {pending ? "Kaydediliyor" : "Kaydet"}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => {
                if (
                  window.confirm(
                    `"${work.name.en || work.slug}" kapak ve görselleriyle birlikte silinsin mi?`,
                  )
                )
                  startDelete(() => deleteProject(work.slug));
              }}
              className="main-button h-11! sm:h-11! text-base! bg-dark! hover:bg-red-500! hover:text-white! disabled:opacity-60"
            >
              Sil
            </button>
          </div>
          {state && !pending && (
            <p
              role={state.status === "error" ? "alert" : "status"}
              className={`text-sm ${state.status === "error" ? "text-red-300" : "text-milk/60"}`}
            >
              {state.message}
            </p>
          )}
        </div>

        {/* kapak listelerin görselidir (ana sayfa, works, diğer işler); showcase'te de başlığın altında, gövdenin
            kanvasından ayrı bir blok olarak kırpılmadan görünür */}
        <div className={row}>
          <div className="flex items-center justify-between gap-3">
            <p className={rowTitle}>Kapak</p>
            {/* neden input hep burada: kapak seçilince boş alan kırpma arayüzüne dönüşüyor; input onunla birlikte
                unmount olsaydı seçilen dosya kayıtta gitmezdi */}
            <label className="cursor-pointer rounded-full bg-dark px-3.5 py-1.5 text-sm ease-in-out duration-200 hover:bg-white hover:text-black focus-within:bg-white focus-within:text-black">
              {cover ? "Değiştir" : "Kapak seç"}
              <input
                id="cover"
                type="file"
                name="image"
                accept="image/*"
                aria-label="Kapak"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = URL.createObjectURL(file);
                  setCover(url);
                  // neden: kartlar ve showcase kapağın yerini 1400px genişliğe göre ayırır; oran seçilen dosyadan ölçülür
                  const img = new window.Image();
                  img.onload = () =>
                    setHeight(
                      Math.round((1400 * img.naturalHeight) / img.naturalWidth),
                    );
                  img.src = url;
                }}
              />
            </label>
          </div>
          {cover ? (
            <>
              {/* Kırpma: kapağın tamamı görünür, kadraja alınacak nokta tıklanıp sürüklenerek (ya da odaktayken ok
                  tuşlarıyla, Shift ile 10'ar ya da yüzdeler elle yazılarak) seçilir; yapışılan çizgi vurgulanır; altta kartların gerçek oranlarında canlı önizlenir.
                  neden nokta, kadraj başına kırpma değil: aynı kapak kare, yatay ve hover'da kısalan kadrajlarda
                  gösteriliyor; tek nokta yüzde olarak hepsinde görünür kalır (lib/works.ts) */}
              <button
                type="button"
                aria-label={`Kapak odağı ${position}; ok tuşlarıyla taşı`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  pickFocus(e);
                }}
                onPointerMove={(e) => e.buttons === 1 && pickFocus(e)}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 10 : 1;
                  const [dx, dy] = (
                    {
                      ArrowLeft: [-step, 0],
                      ArrowRight: [step, 0],
                      ArrowUp: [0, -step],
                      ArrowDown: [0, step],
                    } as Record<string, [number, number]>
                  )[e.key] ?? [0, 0];
                  if (!dx && !dy) return;
                  e.preventDefault();
                  setFocus(([x, y]) => [clamp(x + dx), clamp(y + dy)]);
                }}
                className="relative block cursor-crosshair touch-none overflow-hidden rounded-2xl bg-dark outline-hidden ring-works focus-visible:ring-4"
              >
                {/* önizleme blob: adresinden de gelebilir */}
                <img
                  src={cover}
                  alt=""
                  draggable={false}
                  className="block h-auto w-full select-none"
                />
                <span
                  aria-hidden
                  style={{ left: `${focus[0]}%` }}
                  className={`absolute inset-y-0 -translate-x-1/2 ${snapPoints.includes(focus[0]) ? "w-0.5 bg-works" : "w-px bg-white/50"}`}
                />
                <span
                  aria-hidden
                  style={{ top: `${focus[1]}%` }}
                  className={`absolute inset-x-0 -translate-y-1/2 ${snapPoints.includes(focus[1]) ? "h-0.5 bg-works" : "h-px bg-white/50"}`}
                />
                <span
                  aria-hidden
                  style={{ left: `${focus[0]}%`, top: `${focus[1]}%` }}
                  className="absolute size-5 -translate-1/2 rounded-full border-2 border-white bg-works shadow-lg"
                />
              </button>
              {/* kartın kullanıldığı oranlar: ana sayfa şeridi kare, /works ızgarası ve diğer işler 2119/1657 */}
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.28fr)] items-end gap-2">
                {(
                  [
                    ["Ana sayfa", "aspect-square"],
                    ["Works", "aspect-2119/1657"],
                  ] as const
                ).map(([label, aspect]) => (
                  <figure key={label} className="grid gap-1.5">
                    <img
                      src={cover}
                      alt=""
                      style={{ objectPosition: position }}
                      className={`w-full rounded-xl object-cover ${aspect}`}
                    />
                    <figcaption className="text-xs text-milk/60">
                      {label}
                    </figcaption>
                  </figure>
                ))}
              </div>
              {/* odak elle de yazılabilir; yatay ve dikey yüzde, 0 sol/üst, 100 sağ/alt */}
              <div className="grid grid-cols-2 gap-2">
                {(["X", "Y"] as const).map((label, index) => (
                  <label
                    key={label}
                    className="flex h-11 items-center gap-2 rounded-xl bg-dark px-3.5 ease-in-out duration-200 focus-within:bg-white focus-within:text-black"
                  >
                    <span className="font-mono text-xs tracking-widest opacity-50">
                      {label}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={focus[index]}
                      aria-label={`Kapak odağı ${label === "X" ? "yatay" : "dikey"} (%)`}
                      onChange={(e) => {
                        const value = clamp(Number(e.target.value) || 0);
                        setFocus((f) =>
                          index === 0 ? [value, f[1]] : [f[0], value],
                        );
                      }}
                      className="min-w-0 flex-1 [appearance:textfield] bg-transparent text-right tabular-nums outline-hidden [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span className="opacity-50">%</span>
                  </label>
                ))}
              </div>
            </>
          ) : (
            <label
              htmlFor="cover"
              className="grid aspect-[1400/1094] cursor-pointer place-items-center rounded-2xl bg-dark text-milk/60 ease-in-out duration-200 hover:text-white"
            >
              Kapak seç
            </label>
          )}
        </div>

        {/* Behance'teki "spacing between content": kanvastaki modüller arası boşluk, canlı önizlenir */}
        <div className={row}>
          <label htmlFor="gap" className={rowTitle}>
            Modül boşluğu
          </label>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={0}
              max={100}
              value={gap}
              aria-label="Modül boşluğu"
              onChange={(e) => setGap(Number(e.target.value))}
              className="min-w-0 flex-1 accent-white"
            />
            {/* neden sabit 3ch: genişlik rakam sayısıyla değişince (100) kaydırıcı daralıp zıplıyordu */}
            <label className="flex shrink-0 items-baseline font-extrabold text-2xl tabular-nums">
              <input
                id="gap"
                name="gap"
                type="number"
                min={0}
                value={gap}
                onChange={(e) =>
                  setGap(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-[3ch] [appearance:textfield] bg-transparent text-right outline-hidden [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <small className="ml-0.5 text-[0.55em] font-medium text-milk/60">
                px
              </small>
            </label>
          </div>
        </div>

        <div className={row}>
          <p className={rowTitle}>Adres</p>
          <div className="grid grid-cols-[minmax(0,1fr)_9.5rem] gap-2">
            <div>
              <label htmlFor="slug" className={fieldLabel}>
                Slug
              </label>
              <input
                id="slug"
                name="id"
                required
                defaultValue={work.slug}
                className={`${field} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="createdAt" className={fieldLabel}>
                Tarih
              </label>
              {/* tarih kutusu yalnızca günü alır; saat kaydederken korunur (action.ts) */}
              <input
                id="createdAt"
                name="createdAt"
                type="date"
                defaultValue={work.createdAt.slice(0, 10)}
                className={field}
              />
            </div>
          </div>
          <div>
            <label htmlFor="url" className={fieldLabel}>
              Proje adresi
            </label>
            {/* type="url" değil: tarayıcı şemasız "akaci.tr"yi reddediyor, https kaydederken eklenir */}
            <input
              id="url"
              name="url"
              inputMode="url"
              defaultValue={work.url}
              placeholder="Site ya da Behance, isteğe bağlı"
              className={field}
            />
          </div>
        </div>

        {/* Notion export'u: seçilirse kaydederken gövde ve görseller zip'tekiyle değişir */}
        <div className={`${row} pb-0`}>
          <p className={rowTitle}>Notion'dan içe aktar</p>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-dark py-2 pr-2 pl-3.5 ease-in-out duration-200 hover:bg-white hover:text-black focus-within:bg-white focus-within:text-black">
            <span className="min-w-0 truncate">
              {notionName || "Zip seç"}
            </span>
            <Icon icon="ion:archive-outline" aria-hidden className="shrink-0 text-xl" />
            <input
              type="file"
              name="notion"
              accept=".zip"
              className="sr-only"
              onChange={(e) =>
                setNotionName(e.target.files?.[0]?.name || null)
              }
            />
          </label>
          <p className="text-sm text-milk/60">
            Kaydedince kanvastaki içerik zip'teki markdown ve görsellerle
            değişir.
          </p>
        </div>
      </aside>
    </form>
  );
}

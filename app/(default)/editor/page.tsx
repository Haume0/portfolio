import { Icon } from "@iconify/react";
import Image from "next/image";
import Link from "next/link";
import { getAllBlogs } from "@/lib/blogs";
import { getWorks } from "@/lib/works";

const label =
  "font-mono text-[0.6875rem] uppercase tracking-widest text-milk/50";

// Editörün girişi: iki bölümün kısa önizlemesi ve düzenleme bekleyenler, yan yana üç kart. Bölümlerin kendi sayfaları listenin
// tamamını verir; burası "neler var, nerede ne eksik" sorusunu tek bakışta cevaplar.
export default function EditorPage() {
  const works = getWorks({ includeDrafts: true });
  const blogs = getAllBlogs({ includeDrafts: true });

  // Sitede eksik görünecek ya da hiç görünmeyecek olanlar
  const pending: {
    href: string;
    name: string;
    section: string;
    reason: string;
  }[] = [];
  for (const w of works) {
    const item = {
      href: `/editor/works/${w.slug}`,
      name: w.name.en || w.slug,
      section: "Work",
    };
    if (!w.published) pending.push({ ...item, reason: "Taslak" });
    if (!w.image) pending.push({ ...item, reason: "Kapak yok" });
  }
  for (const b of blogs) {
    if (!b.published)
      pending.push({
        href: `/editor/blog/${b.slug}`,
        name: b.title,
        section: "Blog",
        reason: "Taslak",
      });
  }

  return (
    <section
      aria-labelledby="h-editor"
      className="flex flex-col gap-8 rounded-3xl bg-main p-4 sm:p-6 md:p-8"
    >
      <div className="grid gap-5 md:grid-cols-[1.25fr_1fr] md:items-end md:gap-12">
        <h1
          id="h-editor"
          className="font-extrabold text-6xl leading-none tracking-tight sm:text-8xl"
        >
          Editor.
        </h1>
        <p className="max-w-[46ch] font-light text-lg text-milk/80">
          İçerik git'te durur. Burada düzenle, sonra değişikliği commit'le; site
          yeni sürümle güncellenir.
        </p>
      </div>

      {/* neden items-start: kartlar içerikleri kadar uzar; Blog ve Bekleyenler Works yığınının boyuna açılmasın */}
      <div className="grid gap-4 md:grid-cols-2 md:items-start lg:grid-cols-3">
        <SectionCard
          href="/editor/works"
          title="Works"
          count={works.length}
          // neden kırpma kartta: yığında kırpınca öne devrilen kapaklar kartın boş alanının ortasında düz bir çizgiyle
          // kesiliyordu; kartın alt kenarında kesilsinler. neden yalnızca alttan: öne devrilen kapak perspektifte birkaç
          // piksel genişliyor, yandan da kırpınca geniş ekranda kartın kenarına dayanıp kesiliyordu; taşan pay kartlar
          // arasındaki boşluğa düşer
          // @container: yığının perspektifi kartın genişliğinden hesaplanır (aşağıda cqi)
          className="overflow-y-clip @container"
        >
          {/* Plak kasası (cubidron admin'indeki yığının aynısı): kapaklar üst üste biner, her birinin üst ucu görünür. Uca
              gelince öndekiler parmakla aralanmış gibi alt kenarlarından öne devrilir ve düz aşağı kayar; arkadaki kapak
              açığa çıkar. neden yana dönüş yok: çekmecedeki plak sağa sola gidemez, denenince yapay duruyordu.
              neden margin yüzdesi: dikey margin'in yüzdesi kabın genişliğinden hesaplanır, kapak da tam genişlikte
              olduğundan -100%*1094/1400 tam bir kapak yüksekliğidir; yığın 1.75rem'lik uçlarla dizilir (bütün işler sığsın
              diye ince; ad etiketi uca sığıyor).
              neden translate: kayanlar yerleşimi değiştirmez, kart hover'da uzayıp zıplamaz. %92: devrilen kapak
              perspektifte kısalır, tam boy kaydırınca açılan kapağın altında boşluk kalıyordu. Kayan her kapağın yine ucu
              görünür kalır; taşan kısım kartın altındaki boşluğa düşer ve kartın kenarında kırpılır. Kartın iç boşluğu,
              öne devrilip perspektifte genişleyen kapakların yanlarına yer bırakır.
              neden son 10: cubidron'daki yığın 10 işle ekrana sığıyor; 24 işle kart ekrandan uzun oluyor, devrilen
              kapaklar görüş alanının dışında kalıp animasyon kayboluyordu. Tamamı Works sayfasında, başlıktaki sayı
              hepsini sayar. */}
          {/* neden cqi: perspektif kartın genişliğine bağlı. cubidron'daki 90rem burada kısa kalıyordu: portfolio'nun kök
              fontu daha küçük, editörde genişlik sınırı yok, kartlar geniş ekranda büyüyor. neden 350: cubidron'da
              masaüstünde perspektif kapak genişliğinin ~3,4 katı; aynı derinlik hissi için aynı oran. 450'de devrilme
              yassı kalıyordu. */}
          <ul className="perspective-[350cqi]">
            {/* neden ters: getWorks en yeniyi başa koyar; yığında en önde (en altta, tamamı görünen) en yeni iş durmalı */}
            {works
              .slice(0, 10)
              .toReversed()
              .map((work) => (
                <li
                  key={work.slug}
                  // neden açık eğri: cubidron'un temasında ease-in-out (0.42,0,0.58,1), yani yavaş başlayıp yavaş biter;
                  // portfolio'daki Tailwind varsayılanı (0.4,0,0.2,1) hızın çoğunu başta verdiği için kapaklar fırlıyordu
                  className="relative origin-bottom transition-[translate,transform] duration-300 ease-[cubic-bezier(0.42,0,0.58,1)] not-first:mt-[calc(1.75rem_-_100%*1094/1400)] [&:focus-within~li]:translate-y-[calc(92%_-_1.75rem)] [&:focus-within~li]:[transform:rotateX(-18deg)] [&:hover~li]:translate-y-[calc(92%_-_1.75rem)] [&:hover~li]:[transform:rotateX(-18deg)]"
                >
                  {/* yukarı düşen gölge alttaki kapağı üsttekinden ayırır; kapak üstteki kapağın üstünde durur */}
                  <Link
                    href={`/editor/works/${work.slug}`}
                    className="relative block aspect-[1400/1094] overflow-hidden rounded-xl bg-body shadow-[0_-10px_30px_rgba(0,0,0,0.35)]"
                  >
                    {/* taslağın kapağı henüz olmayabilir */}
                    {work.image && (
                      // neden next/image: kapaklar 2-3 MB'lık 2000px PNG; tam boy on katman aynı anda 3B dönünce animasyon
                      // takılıyordu. Optimizer kart genişliğinde küçük kopya verir
                      <Image
                        src={work.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                        style={{ objectPosition: work.focus }}
                        className="object-cover"
                      />
                    )}
                    {/* ad uçta durur ki yığın kapalıyken de (dokunmatikte hover yok) hangi iş olduğu okunsun */}
                    <span className="absolute top-1.5 left-1.5 flex gap-1.5 font-semibold text-xs">
                      <span className="rounded-md bg-black/80 px-2 py-0.5">
                        {work.name.en || work.slug}
                      </span>
                      {!work.published && (
                        <span className="rounded-md bg-black/80 px-2 py-0.5 text-white/70">
                          Taslak
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </SectionCard>

        <SectionCard href="/editor/blog" title="Blog" count={blogs.length}>
          <ul>
            {blogs.map((blog) => (
              <li
                key={blog.slug}
                className="border-white/10 border-t first:border-t-0"
              >
                <Link
                  href={`/editor/blog/${blog.slug}`}
                  className="group/item flex items-center gap-3 py-3"
                >
                  <span className="relative size-11 flex-none overflow-hidden rounded-lg bg-body">
                    {blog.cover && (
                      <img
                        src={blog.cover}
                        alt=""
                        className="absolute inset-0 size-full object-cover"
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold leading-tight duration-200 group-hover/item:text-milk/60">
                      {blog.title}
                    </span>
                    <span className="mt-0.5 block truncate font-mono text-milk/50 text-xs tabular-nums">
                      {blog.date || "Tarih yok"} · /blog/{blog.slug}
                    </span>
                  </span>
                  {!blog.published && (
                    <span className="rounded-md bg-body px-2 py-0.5 font-semibold text-milk/70 text-xs">
                      Taslak
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Bekleyenler" count={pending.length}>
          {pending.length ? (
            <ul>
              {pending.map((p) => (
                <li
                  key={`${p.href}-${p.reason}`}
                  className="border-white/10 border-t first:border-t-0"
                >
                  <Link
                    href={p.href}
                    className="group grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 py-3"
                  >
                    <span className={label}>{p.section}</span>
                    <span className="truncate font-semibold duration-200 group-hover:text-milk/60">
                      {p.name}
                    </span>
                    <span className="rounded-md bg-body px-2 py-0.5 font-semibold text-milk/70 text-xs">
                      {p.reason}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-milk/60">
              Eksik yok; her şey yayında ve kapaklı.
            </p>
          )}
        </SectionCard>
      </div>
    </section>
  );
}

// Bölüm kartı: başlık bölüm sayfasına gider, içindeki her öğe kendi düzenleyicisine. Bekleyenler'in ayrı sayfası yok,
// başlığı link değildir.
function SectionCard(props: {
  href?: string;
  title: string;
  count: number;
  className?: string;
  children: React.ReactNode;
}) {
  // cubidron admin kartının başlığı: sayı rozet değil, başlığın yanında soluk durur
  const heading = (
    <h2 className="flex min-w-0 items-baseline gap-2.5 font-extrabold text-[clamp(1.5rem,2vw,1.875rem)] leading-none tracking-tight">
      <span className="duration-300 ease-in-out group-hover:text-milk/60">
        {props.title}
      </span>
      <span className="text-white/30 tabular-nums">{props.count}</span>
    </h2>
  );
  return (
    // neden min-w-0: blog adresi tek satır (truncate); grid hücresi onun genişliğine açılıp mobilde ekrandan taşıyordu
    <article
      className={`flex min-w-0 flex-col rounded-2xl bg-dark p-5 ${props.className ?? ""}`}
    >
      {props.href ? (
        <Link
          href={props.href}
          className="group mb-5 flex items-center justify-between gap-4"
        >
          {heading}
          <span
            aria-hidden
            className="flex size-9.5 flex-none items-center justify-center rounded-lg bg-body duration-300 ease-in-out group-hover:bg-white group-hover:text-black"
          >
            <Icon icon="ion:arrow-forward" className="text-lg" />
          </span>
        </Link>
      ) : (
        // neden h-9.5: linkli kartlardaki ok butonuyla aynı yükseklik; üç kartın başlığı aynı hizada durur
        <div className="mb-5 flex h-9.5 items-center">{heading}</div>
      )}
      {props.children}
    </article>
  );
}

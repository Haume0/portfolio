"use client";
import { Icon } from "@iconify/react";
import { motion } from "motion/react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useContact } from "@/components/contact";
import MarkdownRenderer from "@/components/md-renderer";
import type { Work } from "@/lib/works";

type ShowcaseWork = Work & { content: string };

const spring = { type: "spring", damping: 25, stiffness: 100 } as const;

// rayın kare butonu; main-button'ın rengi ve hover'ı, boyutu ikon kutusu
const railButton =
  "main-button bg-dark! hover:bg-white! focus-visible:bg-white! p-0! size-12! sm:size-12! text-xl outline-none";

// İşin canlı sitesinin ikonu: önce Google'ın favicon servisi, bulamazsa DuckDuckGo'nunki, o da bulamazsa ok.
// neden next/image: istek ziyaretçinin tarayıcısından değil sunucudan gider ve önbelleklenir, ziyaretçinin IP'si
// servislere gitmez. İki servis de bulamadığında yer tutucu ikonu 404'le döndürüyor; optimizer 404'ü hata sayar,
// onError sıradakine geçer.
// neden DuckDuckGo: Google yalnızca kendi taradığı sitelerin ikonunu verir (yeni siteler 404); DuckDuckGo siteden
// kendisi çeker. Bot korumalı sitelerde (ör. Cloudflare arkasındaki akaci.tr) o da bazen engelleniyor, yine ok kalır.
// Cubidron sitenin kendi /favicon.ico'suna da bakıyor; burada yok, çünkü her alan adına izin vermek görsel optimizer'ı
// herkese açık bir proxy yapardı (next.config.ts ve netlify.toml'da yalnızca bu iki servise izin var).
function SiteIcon({ url }: { url: string }) {
  // neden www'suz: Google bazı siteleri yalnızca çıplak alan adıyla tanıyor (www.fedefood.com 404, fedefood.com 200)
  const domain = new URL(url).hostname.replace(/^www\./, "");
  const sources = [
    `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
    `https://icons.duckduckgo.com/ip3/${domain}.ico`,
  ];
  const [failed, setFailed] = useState(0);
  if (failed >= sources.length)
    return <Icon icon="ion:arrow-up-right" aria-hidden />;
  return (
    <Image
      src={sources[failed]}
      alt=""
      // neden 64: optimizer görüntülenen boyuta göre küçük kopya üretiyordu ve ikon bulanıktı; kaynak 64px'ten
      // aşağı küçültülmesin, boyutu CSS belirler
      width={64}
      height={64}
      onError={() => setFailed(failed + 1)}
      className="size-7 object-contain"
    />
  );
}

// useState gibi kullanılır ama açık iş URL'de tutulur (/works/<slug>): link paylaşılabilir ve doğrudan açılabilir.
// Native pushState Next router'ıyla senkron çalışır; sayfa yeniden render edilmeden usePathname güncellenir, geri tuşu
// da modalı kapatır.
export function useShowcase(works: ShowcaseWork[]) {
  const pathname = usePathname();
  // Modal bu sayfada pushState ile açıldıysa kapatmak history.back() olur; aksi halde (link doğrudan açıldıysa) back
  // siteden çıkaracağı için /works'e replace edilir. neden /works: doğrudan açılan /works/<slug> o sayfayı render
  // eder, modal kalkınca altındaki sayfa adresiyle eşleşir.
  const pushed = useRef(false);

  const work = works.find((w) => pathname === `/works/${w.slug}`);
  const setWork = (next?: ShowcaseWork) => {
    if (next) {
      // neden: modal açıkken başka işe geçmek geçmişe yeni kayıt eklemez; kapatınca (back) altındaki sayfaya döner
      if (work) {
        window.history.replaceState(null, "", `/works/${next.slug}`);
        return;
      }
      pushed.current = true;
      window.history.pushState(null, "", `/works/${next.slug}`);
      return;
    }
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, "", "/works");
    }
  };

  return [work, setWork] as const;
}

// Behance tarzı iş vitrini: bulanık koyu zemin üstünde başlık, kapak ve gövde kanvası, sağında eylem rayı, altta diğer
// işler. Çıkış animasyonu için AnimatePresence içinde render edilmeli; scroll kilidi ve odak dönüşü unmount'ta, yani
// çıkış animasyonu bittikten sonra çalışır.
export default function Showcase({
  work,
  works,
  onSelect,
}: {
  work: ShowcaseWork;
  works: ShowcaseWork[];
  // undefined: kapat
  onSelect: (work?: ShowcaseWork) => void;
}) {
  const contact = useContact();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // "Let's talk"tan kapatılınca iletişim modalı showcase kalktıktan sonra bu başlıkla açılır (aşağıda cleanup).
  // neden ref'te başlık: modal içinde başka işe geçilmiş olabilir; cleanup ilk açılan işi görür
  const toContact = useRef<string | null>(null);
  const [copied, setCopied] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  // başlığın altındaki ilk modül kapaktır; en-boy oranı kolon genişliğini belirler (aşağıda maxWidth)
  const ratio = 1400 / work.height;

  // neden: showModal dialog'u top layer'a alır; arkadaki sayfa inert olur, odak modalda kalır
  // biome-ignore lint/correctness/useExhaustiveDependencies: yalnızca açılışta ve kapanışta çalışır
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    // neden: showModal odağı ilk butona (Kapat) veriyor ve main-button odakta beyaza dönüyordu; odak dialog'un
    // kendisinde başlar, Tab'la butonlara geçen klavye kullanıcısı odağı yine görür
    dialog.focus({ focusVisible: false } as FocusOptions);
    return () => {
      document.body.style.overflow = overflow;
      // neden: iletişim modalı sayfada fixed duruyor; showcase top layer'da olduğu için açıkken onun altında kalırdı
      if (toContact.current) contact.open({ title: toContact.current });
      // neden: dialog DOM'dan kaldırılınca tarayıcı odağı tetikleyen linke geri vermiyor; klavye kullanıcısı listede
      // yerini kaybetmesin diye odak geri verilir ama ring gösterilmez.
      // focusVisible TS DOM tiplerinde henüz yok; Chromium, Firefox ve Safari 18.4+ destekliyor
      else
        trigger?.focus({
          preventScroll: true,
          focusVisible: false,
        } as FocusOptions);
    };
  }, []);

  // başlık yüksekliği kolon genişliğini belirler (aşağıda maxWidth); başlık daraldıkça satır kırıp uzayabilir
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const observer = new ResizeObserver(() =>
      setHeaderHeight(header.offsetHeight),
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  // modal içinde başka işe geçince yeni iş baştan okunur
  // biome-ignore lint/correctness/useExhaustiveDependencies: effect'i tetikleyen iş değişimi; gövde slug'ı okumuyor
  useEffect(() => {
    dialogRef.current?.scrollTo({ top: 0 });
    setCopied(false);
  }, [work.slug]);

  // neden: sistemin paylaşım menüsü (mobil, macOS, Windows) varsa o açılır; yoksa (ör. Linux masaüstü) link
  // kopyalanır. Menüyü kapatmak AbortError fırlatır, bu bir hata değil.
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: work.name.en, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // neden sınırlı: iş sayısı arttıkça bölüm modalın sonunu kaplamasın. 6, 2 ve 3 kolonlu gridi tam satır doldurur.
  // Açık işten sonrakiler sırayla (sona gelince baştan) alınır; her işte aynı ilk 6 iş tekrar etmesin.
  const index = works.findIndex((w) => w.slug === work.slug);
  const others = [...works.slice(index + 1), ...works.slice(0, index)].slice(
    0,
    6,
  );

  return (
    <motion.dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby="showcase-title"
      // Esc: dialog kendi kapanmasın, URL ve çıkış animasyonu onSelect üzerinden yürüsün
      onCancel={(e) => {
        e.preventDefault();
        onSelect();
      }}
      // içeriğin dışındaki boşluğa (data-dismiss) tıklamak kapatır
      data-dismiss
      onClick={(e) =>
        (e.target as HTMLElement).hasAttribute("data-dismiss") && onSelect()
      }
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3, delay: 0.1 } }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto overscroll-contain bg-dark/80 backdrop-blur-sm p-0 text-white outline-none backdrop:bg-transparent"
    >
      <motion.div
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{
          y: 80,
          opacity: 0,
          transition: { duration: 0.3, ease: [0.22, 0.61, 0.36, 1] },
        }}
        transition={{ ...spring, delay: 0.1 }}
        data-dismiss
        // Başlık + kapak ilk ekrana kırpılmadan sığsın diye kolon genişliği, üst boşluk, başlık, kapağın altındaki
        // boşluk (--gap) ve altta görünecek pay (5rem) düşülen yükseklikten kapağın oranıyla hesaplanır. neden: altındaki
        // içerik ilk ekranda biraz görünmezse modalın kaydırılabildiği anlaşılmıyor. Dikey (oranı 1'in altında) bir kapak
        // zaten ekrana sığmaz; onu sığdırmak kolonu daraltırdı, o durumda tam genişlik kullanılır. Kanvas ve diğer işler
        // aynı kolonda olduğundan hepsi aynı genişlikte kalır.
        style={{
          maxWidth:
            ratio < 1
              ? "84rem"
              : `min(84rem, calc((100dvh - var(--pt) - ${headerHeight}px - 2 * var(--gap) - 5rem) * ${ratio} + 2 * var(--px)))`,
        }}
        // ray masaüstünde sağdaki payda (--px) durur; kolon ortada kalsın diye iki yana aynı pay bırakılır.
        // --gap kapak, kanvas ve diğer işler arası boşluk; --pad gövdedeki metnin iç payı.
        className="relative mx-auto flex flex-col gap-(--gap) px-(--px) pt-(--pt) pb-10 [--gap:clamp(1rem,2vw,1.5rem)] [--pad:clamp(1.25rem,3vw,3rem)] [--pt:5.5rem] [--px:1rem] sm:[--px:2rem] lg:[--pt:2.5rem] lg:[--px:6rem]"
      >
        {/* Behance'teki eylem rayı: mobilde sağ üstte yatay ve yalnızca ikon, masaüstünde kanvasın sağında dikey, her
            ikonun altında adıyla. Etiketler aria-hidden; butonların kendi aria-label'ı var.
            neden kolonun içinde ve sticky: ekranın köşesinde sabitken geniş ekranda tasarımdan kopuk kalıyordu;
            fixed olamaz, kolon giriş animasyonunda transform alıyor ve fixed çocuklar ona göre konumlanır. Sarmalayıcı
            kolonun boyunca uzanır ki ray kaydırırken yapışık kalsın; boş kısmına tıklamak kapatır. */}
        <div
          data-dismiss
          className="absolute inset-y-0 right-(--px) z-10 pt-4 lg:right-0 lg:w-(--px) lg:pt-(--pt)"
        >
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24, transition: { duration: 0.2 } }}
            transition={{ ...spring, delay: 0.2 }}
            className="sticky top-4 flex gap-2 text-center text-xs font-medium lg:top-8 lg:flex-col lg:items-center lg:gap-4"
          >
            <button
              type="button"
              aria-label="Close"
              title="Close"
              onClick={() => onSelect()}
              className={railButton}
            >
              <Icon icon="ion:close" />
            </button>
            <span className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                aria-label={copied ? "Copied" : "Share"}
                title={copied ? "Copied" : "Share"}
                onClick={share}
                className={railButton}
              >
                <Icon icon={copied ? "ion:checkmark" : "ion:share-social"} />
              </button>
              <span aria-hidden className="hidden w-16 lg:block">
                {copied ? "Copied" : "Share"}
              </span>
            </span>
            {/* neden "Visit": adres canlı site de olabilir Behance sayfası da; nereye gidildiğini favicon gösterir */}
            {work.url && (
              <span className="flex flex-col items-center gap-1.5">
                <a
                  href={work.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit"
                  title="Visit"
                  className={railButton}
                >
                  <SiteIcon key={work.url} url={work.url} />
                </a>
                <span aria-hidden className="hidden w-16 lg:block">
                  Visit
                </span>
              </span>
            )}
            <span className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                aria-label="Let's talk"
                title="Let's talk"
                onClick={() => {
                  toContact.current = `💡 I want a project like ${work.name.en}!`;
                  onSelect();
                }}
                className={`${railButton} bg-works!`}
              >
                <Icon icon="ion:chatbubble-ellipses" />
              </button>
              <span aria-hidden className="hidden w-16 lg:block">
                Let's talk
              </span>
            </span>
          </motion.div>
        </div>

        {/* Ray mobilde sağ üstte; başlık onunla çakışmasın diye --pt mobilde daha büyük */}
        <header ref={headerRef} className="flex flex-col gap-2">
          {work.kind.en && (
            <p className="text-base sm:text-lg text-milk/60">{work.kind.en}</p>
          )}
          <h1
            id="showcase-title"
            className="font-extrabold text-5xl sm:text-7xl lg:text-8xl leading-[0.95]"
          >
            {work.name.en}
          </h1>
          <p className="max-w-[60ch] font-light text-lg sm:text-xl lg:text-2xl text-milk/80">
            {work.desc.en}
          </p>
        </header>

        {/* neden: iş açıldığında ilk görülen görsel listede tıklanan kapak olsun */}
        <img
          src={work.image}
          width={1400}
          height={work.height}
          alt={work.name.en}
          className="block w-full h-auto rounded-3xl"
        />
        {/* Behance'teki proje kanvası: gövdenin modülleri (görseller, metinler) dış köşeleri yuvarlak tek bir kanvasta,
            aralarında işin gap'i kadar boşlukla dizilir (markdownClasses.canvas). Gövde boşsa kanvas hiç çizilmez. */}
        {work.content.trim() && (
          <article
            style={{ "--module-gap": `${work.gap}px` } as React.CSSProperties}
            className="overflow-clip rounded-3xl bg-body"
          >
            <MarkdownRenderer content={work.content} canvas />
          </article>
        )}

        {others.length > 0 && (
          <section aria-labelledby="showcase-more" className="mt-6">
            <h2
              id="showcase-more"
              className="mb-4 font-extrabold text-3xl sm:text-4xl"
            >
              More Works
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((other) => (
                <li key={other.slug}>
                  {/* neden <a>: arama motorları yalnızca href'li linkleri takip eder; tıklama modalda işi değiştirir */}
                  <a
                    href={`/works/${other.slug}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey) return;
                      e.preventDefault();
                      onSelect(other);
                    }}
                    className="group block rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-white"
                  >
                    <span className="block overflow-hidden rounded-2xl bg-body">
                      <img
                        src={other.image}
                        alt=""
                        loading="lazy"
                        className="aspect-[1400/1094] w-full object-cover object-top-left ease-smooth duration-500 group-hover:scale-[1.03]"
                      />
                    </span>
                    <span className="mt-3 flex justify-between gap-4 text-sm sm:text-base">
                      <b className="font-bold truncate">{other.name.en}</b>
                      <span className="text-milk/60 shrink-0">
                        {other.kind.en}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </motion.div>
    </motion.dialog>
  );
}

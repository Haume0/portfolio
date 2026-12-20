"use client";
import { Icon } from "@iconify/react";
import {
  AnimatePresence,
  type MotionStyle,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useRef, useState } from "react";
import ImageTrace from "@/components/imagetrace";
import WorkCard from "@/components/works/card";
import Showcase, { useShowcase } from "@/components/works/showcase";
import type { Work } from "@/lib/works";
import useSocials from "@/store/socials";

const spring = { type: "spring", damping: 25, stiffness: 100 } as const;

type IndexWork = Work & { content: string };

export default function WorksIndex({ works }: { works: IndexWork[] }) {
  const socials = useSocials();
  const [view, setView] = useState<"grid" | "index">("grid");
  const [showcase, setShowcase] = useShowcase(works);

  return (
    // overflow-x-clip: index modunda ImageTrace imleçle sağ kenara gelince yatay scroll açmasın;
    // clip (hidden değil) dikeyi serbest bırakır, görsel satırların üstüne taşabilir
    <section className="bg-works p-4 sm:p-6 md:p-8 flex flex-col rounded-3xl overflow-x-clip">
      <AnimatePresence>
        {showcase && (
          <Showcase
            key="showcase"
            work={showcase}
            works={works}
            onSelect={setShowcase}
          />
        )}
      </AnimatePresence>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        {/* Hero ile aynı ölçek: font-size 15cqw ile sınırlı, dar ekranda taşmaz */}
        <div className="@container flex-1 flex flex-col items-start">
          <motion.h1
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ ...spring, delay: 0.3 }}
            className="font-lato font-black uppercase text-white leading-[88%] text-[min(4.5rem,15cqw)] sm:text-[min(9rem,15cqw)]"
          >
            All Works
            {/*<sup className="font-sora font-light text-[0.3em] ml-2">
              ({works.length})
            </sup>*/}
          </motion.h1>
          <motion.p
            initial={{ y: "-40%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ ...spring, delay: 0.5 }}
            className="font-medium text-lg sm:text-xl mt-4"
          >
            Everything I've designed & built, in one place ✦
          </motion.p>
        </div>
        <motion.div
          initial={{ x: "40%", opacity: 0 }}
          animate={{ x: "0%", opacity: 1 }}
          transition={{ ...spring, delay: 0.4 }}
          className="flex flex-wrap gap-2 lg:justify-end"
        >
          {(["grid", "index"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={`main-button capitalize ${view === option ? "bg-white! text-black!" : ""}`}
            >
              <Icon icon={option === "grid" ? "ion:grid" : "ion:list"} />
              {option}
            </button>
          ))}
          <a
            href={socials.getSocial("GitHub")?.url}
            target="_blank"
            rel="noopener"
            className="main-button"
          >
            <Icon icon="mdi:github" className="text-2xl" />
            GitHub
          </a>
          <a
            href={socials.getSocial("Behance")?.url}
            target="_blank"
            rel="noopener"
            className="main-button"
          >
            <Icon icon="mdi:behance" className="text-2xl" />
            Behance
          </a>
        </motion.div>
      </div>

      <AnimatePresence mode="wait">
        {view === "grid" ? (
          <WorksGrid key="grid" works={works} onInspect={setShowcase} />
        ) : (
          <motion.ul
            key="index"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-2 mt-12"
          >
            {works.map((work, idx) => (
              <motion.li
                key={work.slug}
                initial={{ x: -40, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ ...spring, delay: idx * 0.04 }}
                className="relative hover:z-10"
              >
                {/* Neden <a>: Google yalnızca href'li linkleri takip eder; tıklama yine modalı açar. */}
                <a
                  href={`/works/${work.slug}`}
                  onClick={(e) => {
                    // Cmd/Ctrl-tık yeni sekmede gerçek sayfayı açsın.
                    if (e.metaKey || e.ctrlKey) return;
                    e.preventDefault();
                    setShowcase(work);
                  }}
                  className="group w-full flex items-center gap-4 sm:gap-8 p-4 sm:px-6 rounded-2xl bg-body text-left cursor-pointer ease-smooth duration-500 hover:bg-milk hover:text-dark focus-visible:bg-milk focus-visible:text-dark outline-none"
                >
                  <span className="font-mono text-sm sm:text-base opacity-50 shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 min-w-0 font-extrabold text-3xl sm:text-5xl lg:text-6xl leading-tight truncate">
                    {work.name.en}
                  </span>
                  <span className="hidden lg:line-clamp-2 w-1/3 font-light text-lg leading-tight opacity-70">
                    {work.desc.en}
                  </span>
                  <Icon
                    icon="ion:arrow-forward"
                    className="shrink-0 text-3xl ease-in-out duration-300 group-hover:-rotate-45"
                  />
                </a>
                {/* Blog listesindeki gibi kapak imleci takip eder; parent olarak li'yi dinler */}
                <ImageTrace
                  image={work.image}
                  title={work.name.en}
                  focus={work.focus}
                />
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </section>
  );
}

// Ayrı bileşen: useScroll hedef elemanı mount anında bağlar, grid ↔ index geçişinde yeniden kurulması gerekir
function WorksGrid({
  works,
  onInspect,
}: {
  works: IndexWork[];
  onInspect: (work: IndexWork) => void;
}) {
  const gridRef = useRef<HTMLUListElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: gridRef,
    offset: ["start end", "end start"],
  });
  // Orta sütun aşağıda başlar ve scroll'da diğerlerinden hızlı yükselir (zigzag parallax).
  // Yalnızca lg'deki 3 sütunlu düzende uygulanır; lg:pb-40 aşağı kaymanın payını bırakır.
  // Kayma li'ye değil içindeki link'e verilir: li satır hizasında kalır, böylece satırdaki
  // 3 kart görünüme aynı anda girer ve giriş gecikmesi soldan sağa düzgün kademelenir.
  const middleColumnY = useTransform(
    scrollYProgress,
    [0, 1],
    ["10rem", "-6rem"],
  );

  return (
    <motion.ul
      ref={gridRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={
        reduceMotion
          ? undefined
          : ({ "--column-y": middleColumnY } as MotionStyle)
      }
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mt-12 lg:pb-40 lg:[&>li:nth-child(3n+2)>div>a]:translate-y-(--column-y)"
    >
      {works.map((work, idx) => (
        // Gözlenen li ölçeklenmez; scale(0.4) içteki div'de. Yoksa observer küçülmüş kutuyu görür ve
        // kart ancak ortası ekrana girince belirir, hızlı scroll'da boşluk kalır.
        <motion.li
          key={work.slug}
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true }}
        >
          {/* Ana sayfadaki works/tech kartlarıyla aynı giriş: scale(0.4) → 1, satır içinde kademeli */}
          <motion.div
            variants={{
              hidden: { scale: 0.4, opacity: 0 },
              shown: { scale: 1, opacity: 1 },
            }}
            transition={{ ...spring, delay: (idx % 3) * 0.2 }}
          >
            {/* kapak oranında, sütun genişliğinde; ana sayfadaki şeritle aynı kart */}
            <WorkCard
              work={work}
              onInspect={() => onInspect(work)}
              className="w-full aspect-2119/1657"
            />
          </motion.div>
        </motion.li>
      ))}
    </motion.ul>
  );
}

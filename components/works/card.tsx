import { Icon } from "@iconify/react";
import type { Work } from "@/lib/works";

// İş kartı; ana sayfadaki şerit ve /works ızgarası aynı kartı kullanır, boyutunu (genişlik, oran) className verir.
// Dinlenmede yalnızca kapak; hover/focus'ta kapak küçülüp ad ve açıklamayı alttan açar, kapağın üstünde tür ve
// "View Project" belirir. Kart oranı sabit (border-box), padding değişse de dış boyut aynı kalır ve yerleşim zıplamaz.
// compact: showcase'in "More Works" gibi dar ızgaralar için; aynı davranış, ama açıklama ve "View Project" yok, metin
// alanı tek satırlık ada iner ve paylar küçülür. neden: dar kartta 6rem'lik metin alanı kapağı ezip etiketleri üst üste
// bindiriyordu.
export default function WorkCard({
  work,
  onInspect,
  compact = false,
  className = "",
}: {
  work: Work;
  onInspect: () => void;
  compact?: boolean;
  className?: string;
}) {
  return (
    // Neden <a>: Google'ın /works/:slug'ı takip etmesi için; tıklama showcase'i açar, Cmd/Ctrl-tık yeni sekmede
    // gerçek sayfayı açar. draggable=false: native link sürüklemesi ana sayfadaki DragWrapper'ın kaydırmasını ele
    // geçirmesin. transition yalnızca padding/ring: /works'teki parallax translate'i de geçişe girerse kart
    // scroll'un gerisinde kalır.
    <a
      href={`/works/${work.slug}`}
      draggable={false}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        onInspect();
      }}
      className={`group flex flex-col p-0 ${compact ? "gap-2 hover:p-2 focus-visible:p-2 rounded-2xl" : "gap-3 hover:p-3 focus-visible:p-3 rounded-3xl"} bg-dark text-left overflow-hidden cursor-pointer transition-[padding,box-shadow] ease-smooth duration-500 outline-none focus-visible:ring-4 focus-visible:ring-white ${className}`}
    >
      {/* Yüzde yerine sabit pay animasyonu taşır; hover'daki shrink ise metin o paydan uzun kalırsa (font metrikleri,
          iki satır açıklama) kapağı biraz daha küçültür. neden: yalnız sabit payla açıklamanın 2. satırı kırpılıyordu. */}
      <span
        className={`relative block w-full h-full shrink-0 group-hover:shrink group-focus-visible:shrink overflow-hidden ease-smooth duration-500 ${compact ? "rounded-xl group-hover:h-[calc(100%-2.25rem)] group-focus-visible:h-[calc(100%-2.25rem)]" : "rounded-2xl group-hover:h-[calc(100%-6rem)] group-focus-visible:h-[calc(100%-6rem)]"}`}
      >
        <img
          src={work.image}
          alt={work.name.en}
          loading="lazy"
          draggable={false}
          // kadraja alınan nokta işe göre editörde seçilir (lib/works.ts)
          style={{ objectPosition: work.focus }}
          className="size-full object-cover"
        />
        {/* işin türü; dinlenmede kapak temiz kalsın diye "View Project" gibi yalnızca hover/odakta */}
        {work.kind.en && (
          <span
            className={`absolute ${compact ? "bottom-2 left-2" : "bottom-3 left-3"} h-7 px-3 text-xs flex items-center rounded-full bg-black/50 text-white backdrop-blur-xl opacity-0 -translate-x-4 ease-smooth duration-500 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0`}
          >
            {work.kind.en}
          </span>
        )}
        <span
          className={`absolute flex items-center gap-2 ${compact ? "top-2 right-2" : "top-3 right-3"}`}
        >
          {!compact && (
            <span className="h-12 px-5 flex items-center rounded-full bg-black/50 text-white backdrop-blur-xl opacity-0 translate-x-4 ease-smooth duration-500 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0">
              View Project
            </span>
          )}
          <span
            className={`${compact ? "size-9 text-lg" : "size-12 text-2xl"} rounded-full bg-dark/50 backdrop-blur-xl text-white flex items-center justify-center`}
          >
            <Icon
              icon="ion:arrow-forward"
              className="ease-in-out duration-300 group-hover:-rotate-45"
            />
          </span>
        </span>
      </span>
      {compact ? (
        <span className="shrink-0 px-1 font-bold text-lg leading-7 truncate">
          {work.name.en}
        </span>
      ) : (
        // neden shrink-0: line-clamp'li satırlar overflow:hidden olduğundan min-height'ları 0'a iner; metin de
        // küçülebilirse sığmayan alanı kapakla paylaşıp 2. satırı yine kırpar. Küçülen yalnızca kapak olmalı.
        <span className="shrink-0 flex flex-col min-w-0 px-2">
          <span className="font-bold text-2xl line-clamp-1">
            {work.name.en}
          </span>
          <span className="font-light text-base text-milk/70 line-clamp-2">
            {work.desc.en}
          </span>
        </span>
      )}
    </a>
  );
}

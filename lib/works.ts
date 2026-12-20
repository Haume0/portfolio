import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

// İşler git'te, public/works/<slug>/index.md olarak durur: frontmatter iş kartının alanlarıdır, gövde işin detay
// içeriğidir (markdown). Kapak aynı klasörde image.<uzantı>, içerikteki görseller assets/ altında. Klasör adı slug'dır.
// Dosyalar localhost'taki /editor/works'ten ya da elle düzenlenir; canlı site yalnızca okur.
// Veri modeli Cubidron sitesindekiyle aynı (iki site aynı dosyaları okuyabilsin); tek fark varsayılan dil.
// Metin alanları tek dilli ya da çevrilmiş olabilir: frontmatter'da düz metin (`name: Fedefood`) tek dillidir, her dilde
// aynı gösterilir; `en:`/`tr:` nesnesi çevrilmiş alandır. Okununca ikisi de { en, tr } olur, tek dillide tr boş kalır ve
// sitede EN gösterilir. neden: çeviri zorunlu olunca iki dil iki kat iş oluyordu; site şimdilik yalnızca İngilizce,
// ikinci dil eklenince içerik dosyaları zaten hazır.
export type Locale = "en" | "tr";
export type Text = Record<Locale, string>;

export type Work = {
  slug: string;
  name: Text;
  image: string;
  height: number; // kapağın 1400px genişlikteki yüksekliği
  // kapağın kartlarda kadraja alınan noktası, CSS object-position olarak ("30% 20%"). neden yüzde: kapak kare, yatay ve
  // hover'da kısalan kadrajlarda kırpılıyor; yüzde, resmin o noktasını kutunun aynı noktasına oturttuğu için seçilen
  // yer her kadrajda görünür kalır
  focus: string;
  kind: Text; // işin türü
  desc: Text;
  url: string; // projenin adresi (canlı site ya da Behance), isteğe bağlı; boşsa showcase'te ziyaret butonu çıkmaz
  gap: number; // showcase'te gövde modülleri (görseller) arası boşluk, px; Behance'teki "spacing between content". 0: kesintisiz
  // projenin tarihi; listeler en yeniden eskiye sıralanır. Gün (YYYY-MM-DD) ya da tam ISO zaman damgası olabilir.
  // neden saat: aynı gün eklenen işlerin sırası saatle verilir
  createdAt: string;
  featured: boolean; // ana sayfadaki works bölümünde görünür
  published: boolean; // taslaklar yalnızca editörde görünür
};

export const worksDirectory = path.join(process.cwd(), "public", "works");

// neden: taslak eksik alanlarla kaydedilebiliyor; eksik metin boş gelir ki editör ve tipler hep aynı şekli görsün
const text = (value: unknown): Text => {
  if (typeof value === "string") return { en: value, tr: "" };
  const v = (value ?? {}) as Partial<Text>;
  return { en: v.en ?? "", tr: v.tr ?? "" };
};

export function getWork(slug: string): (Work & { content: string }) | null {
  // neden: slug /works/<slug> URL'inden de gelir; ../ ile public/works dışındaki dosyalar okunmasın
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const file = path.join(worksDirectory, slug, "index.md");
  if (!fs.existsSync(file)) return null;
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  return {
    slug,
    name: text(data.name),
    image: data.image ?? "",
    height: data.height ?? 1094,
    // neden: elle yazılan bozuk değer kartı kırmasın; yoksa ya da geçersizse eski sabit davranış (sol üst)
    focus: /^\d+(\.\d+)?% \d+(\.\d+)?%$/.test(data.focus)
      ? data.focus
      : "0% 0%",
    kind: text(data.kind),
    desc: text(data.desc),
    // neden: elle düzenlenen dosyada bozuk adres showcase'i (alan adını okurken) kırmasın; geçersizse yok sayılır
    url: URL.canParse(data.url) ? data.url : "",
    // neden: modüller ayrık dursun diye varsayılan 16
    gap: data.gap ?? 16,
    // neden: YAML tırnaksız tarihi Date olarak okur; elle yazılan dosyada iki biçim de olabilir. Eksikse boş kalır
    // ve listenin sonuna düşer
    createdAt:
      data.createdAt instanceof Date
        ? data.createdAt.toISOString()
        : String(data.createdAt ?? ""),
    featured: data.featured === true,
    published: data.published === true,
    content,
  };
}

// Gövde de listeyle gelir: showcase modalı işi sunucuya gitmeden, tıklandığı anda açar.
export function getWorks({ includeDrafts = false } = {}): (Work & {
  content: string;
})[] {
  if (!fs.existsSync(worksDirectory)) return [];
  return (
    fs
      .readdirSync(worksDirectory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => getWork(entry.name))
      // neden: index.md olmayan klasör iş değildir
      .filter((work) => work !== null)
      .filter((work) => includeDrafts || work.published)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  );
}

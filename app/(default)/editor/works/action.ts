"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import AdmZip from "adm-zip";
import matter from "gray-matter";

import { removeUnreferencedAssets } from "@/lib/content-assets";
import { getWork, type Text, type Work, worksDirectory } from "@/lib/works";

type FileData = {
  buffer: Buffer;
  name: string;
};

type ProjectImportData = {
  content: string;
  embeds: FileData[];
  mdFileFound: boolean;
};

function slugify(value: string) {
  const trMap: Record<string, string> = {
    ç: "c",
    Ç: "c",
    ğ: "g",
    Ğ: "g",
    ı: "i",
    I: "i",
    İ: "i",
    ö: "o",
    Ö: "o",
    ş: "s",
    Ş: "s",
    ü: "u",
    Ü: "u",
  };

  return (
    value
      .replace(/[çÇğĞıIİöÖşŞüÜ]/g, (char) => trMap[char] || char)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "project"
  );
}

function normalizeZipPath(value: string) {
  return value.replace(/\\/g, "/").replace(/^\/+/, "");
}

function collectZipEntries(zip: AdmZip, projectData: ProjectImportData) {
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;

    const fullPath = normalizeZipPath(entry.entryName);
    const baseName = path.posix.basename(fullPath);

    if (!baseName || fullPath.startsWith("__MACOSX/")) continue;

    if (baseName.endsWith(".zip")) {
      collectZipEntries(new AdmZip(entry.getData()), projectData);
      continue;
    }

    if (baseName.endsWith(".md") && !projectData.mdFileFound) {
      projectData.mdFileFound = true;
      projectData.content = entry.getData().toString("utf8").trim();
      continue;
    }

    if (!baseName.endsWith(".md")) {
      projectData.embeds.push({
        buffer: entry.getData(),
        name: fullPath,
      });
    }
  }
}

function getSafeAssetName(file: FileData, usedNames: Set<string>) {
  const parsed = path.parse(path.posix.basename(file.name));
  const base = slugify(parsed.name);
  const extension = parsed.ext.toLowerCase();
  let fileName = `${base}${extension}`;
  let index = 2;

  while (usedNames.has(fileName)) {
    fileName = `${base}-${index}${extension}`;
    index += 1;
  }

  usedNames.add(fileName);
  return fileName;
}

function replaceAssetReferences(
  content: string,
  originalPath: string,
  publicPath: string,
) {
  const normalized = normalizeZipPath(originalPath);
  const baseName = path.posix.basename(normalized);
  const candidates = new Set([
    normalized,
    baseName,
    encodeURI(normalized),
    encodeURI(baseName),
    normalized.replace(/ /g, "%20"),
    baseName.replace(/ /g, "%20"),
  ]);

  // Neden: Adaylar tek geçişte, uzundan kısaya değiştirilir. Sırayla değiştirmek, dosya adı zaten güvenli
  // olduğunda (anasayfa.webp) kısa adı az önce yazılan yolun içinde tekrar bulup yolu ikiliyordu.
  const pattern = [...candidates]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((candidate) => candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  return content.replace(new RegExp(pattern, "g"), publicPath);
}

function getString(formdata: FormData, key: string, fallback = "") {
  const value = formdata.get(key);
  return typeof value === "string" ? value.trim() : fallback;
}

function getText(formdata: FormData, key: string) {
  const value = formdata.get(key);
  // Neden: Tarayıcı form metnini CRLF ile gönderiyor; dosyalar LF kalmalı.
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n") : "";
}

function assertSafeId(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !/^[a-z0-9-]+$/.test(value)) {
    throw new Error("Geçersiz proje id değeri.");
  }

  return value;
}

function getProjectDirectory(id: string) {
  const directory = path.resolve(worksDirectory, id);
  const root = path.resolve(worksDirectory);

  if (!directory.startsWith(root + path.sep)) {
    throw new Error("Geçersiz proje yolu.");
  }

  return directory;
}

// alan sırası sabit: elle düzenlerken ve git diff'te her dosya aynı sırayla okunur (Cubidron sitesindekiyle aynı sıra)
async function writeWork(
  slug: string,
  work: Omit<Work, "slug">,
  content: string,
) {
  const { name, image, height, focus, kind, desc, url, gap, createdAt, featured, published } = work;
  // TR'si boş alan tek dillidir, düz metin yazılır (lib/works.ts); TR doluysa en/tr olarak
  const single = (text: Text) => (text.tr ? text : text.en);
  const data = {
    ...(name.en && { name: single(name) }),
    ...(image && { image, height, focus }),
    ...(kind.en && { kind: single(kind) }),
    ...(desc.en && { desc: single(desc) }),
    // isteğe bağlı; boşken dosyaya hiç yazılmaz
    ...(url && { url }),
    gap,
    createdAt,
    featured,
    published,
  };
  // neden: js-yaml 80 karakteri aşan metni `>-` ile birden çok satıra katlıyordu; elle okurken ve diff'te metin tek
  // satır kalsın. gray-matter üçüncü argümanı js-yaml'ın dump seçeneklerine geçiriyor, tipleri bunu bilmiyor.
  const body = content.trim();
  const markdown = matter.stringify(body ? `\n${body}\n` : "", data, {
    lineWidth: -1,
  } as matter.GrayMatterOption<string, never>);
  await fs.writeFile(
    path.join(getProjectDirectory(slug), "index.md"),
    markdown,
    "utf8",
  );
  return markdown;
}

export type SaveState = { status: "ok" | "error"; message: string } | null;

function revalidateWorksPaths() {
  revalidatePath("/");
  revalidatePath("/works", "layout");
  revalidatePath("/editor/works");
}

async function projectExists(id: string) {
  try {
    await fs.access(getProjectDirectory(id));
    return true;
  } catch {
    return false;
  }
}

// Neden: Yeni proje tek bir taslak klasörüyle başlar ki görseller ilk andan itibaren gerçek yerine yüklenebilsin;
// gerçek slug kaydedilince updateProject klasörü yeniden adlandırır.
const draftId = "untitled-project";

// Taslak eksik kaydedilebilir; yayındaki iş sitede eksiksiz görünmeli. Çeviriler isteğe bağlı: yalnızca EN zorunlu.
// Formdan kaydederken de listeden yayına alırken de aynı kural geçerli.
function publishProblem(
  work: Pick<Work, "slug" | "name" | "image" | "kind" | "desc">,
) {
  if (work.slug === draftId) {
    return `Yayına almak için önce slug'ı değiştir; "${draftId}" yayına alınamaz.`;
  }
  const missing = [
    !work.name.en && "ad",
    !work.image && "kapak",
    !work.kind.en && "tür",
    !work.desc.en && "açıklama",
  ].filter(Boolean);
  return missing.length
    ? `Yayına almak için eksik: ${missing.join(", ")}.`
    : null;
}

// Taslak yoksa oluşturur, varsa yarım kaldığı haliyle açar.
export async function openDraftProject() {
  const directory = getProjectDirectory(draftId);

  if (!(await projectExists(draftId))) {
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(
      path.join(directory, "index.md"),
      matter.stringify("", {
        createdAt: new Date().toISOString(),
        featured: false,
        published: false,
      }),
      "utf8",
    );
  }

  revalidateWorksPaths();
  redirect(`/editor/works/${draftId}`);
}

export async function updateProject(
  _prev: SaveState,
  formdata: FormData,
): Promise<SaveState> {
  const originalId = assertSafeId(formdata.get("originalId"));
  const id = slugify(getString(formdata, "id"));
  const original = getWork(originalId);
  const fail = (message: string) => ({ status: "error" as const, message });
  if (!original) return fail("Düzenlenen proje bulunamadı.");

  const text = (key: string): Text => ({
    en: getString(formdata, `${key}.en`),
    tr: getString(formdata, `${key}.tr`),
  });
  const date = getString(formdata, "createdAt");
  const work = {
    name: text("name"),
    kind: text("kind"),
    desc: text("desc"),
    // neden: "akaci.tr" gibi şemasız yazılan adres de kabul edilsin; bağlantı olarak çalışması için https eklenir
    url: getString(formdata, "url").replace(/^(?!https?:\/\/)(?=.)/, "https://"),
    gap: Math.max(0, Number(getString(formdata, "gap")) || 0),
    // form her zaman "x% y%" gönderir (form.tsx); okurken de doğrulanır (lib/works.ts)
    focus: getString(formdata, "focus") || "0% 0%",
    // neden: tarih kutusu yalnızca günü gösterir. Gün değişmediyse (ya da kutu boşsa) dosyadaki değer saatiyle
    // korunur; yoksa aynı gündeki işlerin (sırası saatle verilmiş) sırası kayıtla bozulurdu. Değiştiyse yeni gün yazılır
    createdAt: [original.createdAt.slice(0, 10), ""].includes(date)
      ? original.createdAt
      : date,
    featured: formdata.get("featured") === "true",
    published: formdata.get("published") === "true",
  };
  const manualContent = getText(formdata, "content");
  const imageFile = formdata.get("image") as File | null;
  const newCover = imageFile && imageFile.size > 0 ? imageFile : null;
  const notionFile = formdata.get("notion") as File | null;

  // Doğrulama dosyalara dokunmadan önce yapılır; reddedilen kayıt hiçbir şeyi değiştirmez.
  if (!id) return fail("Slug boş olamaz.");
  if (id !== originalId && (await projectExists(id))) {
    return fail(`"${id}" slug'ı başka bir projede kullanılıyor.`);
  }
  if (work.url && !URL.canParse(work.url))
    return fail("Proje adresi geçersiz.");
  if (work.published) {
    const problem = publishProblem({
      ...work,
      slug: id,
      image: newCover ? newCover.name : original.image,
    });
    if (problem) return fail(problem);
  }

  const originalDirectory = getProjectDirectory(originalId);
  const projectDirectory = getProjectDirectory(id);

  try {
    if (id !== originalId) {
      await fs.rename(originalDirectory, projectDirectory);
    }

    const assetsDirectory = path.join(projectDirectory, "assets");
    let image = original.image
      .split(`/works/${originalId}/`)
      .join(`/works/${id}/`);
    let height = original.height;

    if (newCover) {
      const imageName = `image${path.extname(newCover.name).toLowerCase() || ".webp"}`;
      // neden: uzantı değişince (webp → png) eski kapak klasörde sahipsiz kalmasın
      if (image && path.basename(image) !== imageName) {
        await fs.rm(path.join(projectDirectory, path.basename(image)), {
          force: true,
        });
      }
      await fs.writeFile(
        path.join(projectDirectory, imageName),
        Buffer.from(await newCover.arrayBuffer()),
      );
      image = `/works/${id}/${imageName}`;
      // kapağın oranı tarayıcıda ölçülür (form.tsx); kartlar ve showcase bu yükseklikle yer ayırır
      height = Number(getString(formdata, "height")) || height;
    }

    const projectData: ProjectImportData = {
      content: "",
      embeds: [],
      mdFileFound: false,
    };
    let content = manualContent;

    if (notionFile && notionFile.size > 0) {
      collectZipEntries(
        new AdmZip(Buffer.from(await notionFile.arrayBuffer())),
        projectData,
      );
      // Neden: Eski ekleme formundaki gibi zip'te markdown yoksa editördeki metin korunur.
      if (projectData.mdFileFound) content = projectData.content;

      await fs.rm(assetsDirectory, { recursive: true, force: true });
      await fs.mkdir(assetsDirectory, { recursive: true });

      const usedAssetNames = new Set<string>();
      for (const embed of projectData.embeds) {
        const assetName = getSafeAssetName(embed, usedAssetNames);
        const publicPath = `/works/${id}/assets/${encodeURIComponent(assetName)}`;

        await fs.writeFile(path.join(assetsDirectory, assetName), embed.buffer);
        content = replaceAssetReferences(content, embed.name, publicPath);
      }
    }

    // neden: içerik görselleri klasörün yolunu taşıyor; klasörle birlikte yolları da taşınır
    content = content.split(`/works/${originalId}/`).join(`/works/${id}/`);

    const nextMarkdown = await writeWork(id, { ...work, image, height }, content);

    // Neden: Editörde yüklenip vazgeçilen veya değiştirilen görseller silinir. Kimlik değişikliği ve yol
    // yeniden yazımı bittikten sonra son id ve son metinle çalışır; zip import edildiyse atlanır, çünkü
    // zip'in az önce yazdığı ve markdown'da geçmeyen dosyalar import'un kendi kararıdır.
    if (!(notionFile && notionFile.size > 0)) {
      await removeUnreferencedAssets(
        projectDirectory,
        `/works/${id}/assets/`,
        nextMarkdown,
      );
    }
  } catch (error) {
    console.error("Proje güncellenirken bir hata oluştu:", error);
    throw new Error("Proje güncellenemedi.");
  }

  revalidateWorksPaths();
  // Neden: Slug değişince klasör de değişti; eski adres artık bulunamaz, yeni slug'ın formuna gidilir.
  if (id !== originalId) redirect(`/editor/works/${id}`);
  return { status: "ok", message: "Kaydedildi." };
}

// Listedeki iki bayrak (öne çıkan, yayında) tek tıkla değişir; dosyanın geri kalanı olduğu gibi yeniden yazılır.
// Yayına alma reddedilirse neden döner, liste satırın altında gösterir.
export async function toggleWorkFlag(
  slug: string,
  flag: "featured" | "published",
): Promise<string | null> {
  const work = getWork(assertSafeId(slug));
  if (!work) return "Proje bulunamadı.";

  const { content, ...rest } = work;
  const next = { ...rest, [flag]: !work[flag] };
  if (flag === "published" && next.published) {
    const problem = publishProblem(work);
    if (problem) return problem;
  }

  await writeWork(slug, next, content);
  revalidateWorksPaths();
  return null;
}

// Klasörüyle (kapak ve içerik görselleri) birlikte siler, listeye döner.
export async function deleteProject(slug: string) {
  await fs.rm(getProjectDirectory(assertSafeId(slug)), {
    recursive: true,
    force: true,
  });
  revalidateWorksPaths();
  redirect("/editor/works");
}

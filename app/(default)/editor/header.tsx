"use client";
import { Icon } from "@iconify/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/editor/works", label: "Works" },
  { href: "/editor/blog", label: "Blog" },
];

// Editörün kendi ince bar'ı (cubidron admin header'ının dili): solda logo ve rozet, ortada bölümler, sağda siteyi aç.
// neden sitenin Header'ı değil: o bir vitrin başlığı; editörde her sayfanın tepesinde mor bir kutu kaplıyordu.
export default function EditorHeader() {
  const pathname = usePathname();
  return (
    <header className="flex h-20 items-center justify-between gap-4 px-4 sm:px-6 md:px-8">
      <Link href="/editor" className="flex flex-none items-center gap-3">
        <img src="/haume.svg" alt="Emin Haume Erçoban" className="h-8 w-auto" />
        <span className="rounded-md bg-main px-1.5 py-0.5 font-mono text-[0.6875rem] uppercase tracking-widest">
          Editor
        </span>
      </Link>
      <nav aria-label="Editor" className="flex gap-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            // /editor/works/akaci'de de Works seçili kalsın
            className={`rounded-lg px-3 py-2 font-semibold text-sm duration-200 ease-in-out ${
              pathname.startsWith(link.href)
                ? "bg-white text-black"
                : "text-milk/70 hover:bg-dark hover:text-white"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        // editördeki "Sitede gör" ile aynı buton. neden bg-dark: sayfa zemini main-button'ın bg-body'siyle aynı, buton
        // görünmüyordu. neden döndürülmüş ok: Ionicons'ta arrow-up-right yok, ikon boş kalıyordu
        className="main-button h-11! sm:h-11! px-4! text-base! hidden! sm:flex! bg-dark! hover:bg-white!"
      >
        Siteyi aç
        <Icon icon="ion:arrow-up-outline" aria-hidden className="rotate-45" />
      </a>
    </header>
  );
}

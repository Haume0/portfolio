import type { Metadata, Viewport } from "next";
import { Sora, Lato, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Contact from "@/components/contact";

const sora = Sora({
  weight: ["100", "200", "300", "400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-sora",
  preload: true,
  subsets: ["latin", "latin-ext"],
});

const lato = Lato({
  subsets: ["latin"],
  variable: "--font-lato",
  display: "swap",
  weight: ["100", "300", "400", "700", "900"],
});
const jbmono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const description =
  "Product Designer & Developer Emin Erçoban (Haume). Creative, eye-catching web projects built with modern technologies.";

// Sayfalar yalnızca kendi başlığını verir, template marka ekini tek yerden ekler.
// metadataBase: OG görseli ve canonical gibi relative URL'ler mutlak URL'e çözülür.
// canonical burada yok: child segment'lere miras kalır ve her sayfayı ana sayfaya işaret ettirir.
export const metadata: Metadata = {
  metadataBase: new URL("https://haume.me"),
  title: {
    default: "Haume ▴ Emin Erçoban, Product Designer & Developer",
    template: "%s ▴ Haume",
  },
  description,
  authors: [{ name: "Emin Erçoban", url: "https://haume.me" }],
  openGraph: {
    type: "website",
    siteName: "Haume",
    title: "Haume ▴ Emin Erçoban",
    description,
    locale: "en_US",
    images: [{ url: "/og.webp", width: 1920, height: 1080 }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: { url: "/favico.svg", type: "image/svg+xml" } },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-dark.min.css"
        />
        {/* Schema.org structured data */}
        <script type="application/ld+json">
          {`{
            "@context": "https://schema.org",
            "@type": "Person",
            "name": "Emin Erçoban",
            "alternateName": "Haume",
            "jobTitle": "Product Designer & Developer",
            "description": "Self-taught Product Designer & Developer with 4+ years of experience creating creative and eye-catching projects with modern technologies",
            "url": "https://haume.me",
            "image": "https://haume.me/og.webp",
            "sameAs": [
              "https://github.com/eminercbn",
              "https://linkedin.com/in/eminercbn"
            ],
            "knowsAbout": [
              "Web Development",
              "Frontend Development",
              "Backend Development",
              "React",
              "Next.js",
              "TypeScript",
              "JavaScript",
              "Web Design"
            ],
            "workLocation": {
              "@type": "Place",
              "name": "Remote"
            }
          }`}
        </script>

        {/* prefeching grain texture */}
        <link rel="preload" href="/grain.webp" as="image" />
        <link rel="preload" href="/haume.svg" as="image" />
        <link rel="preload" href="/glowing-star.svg" as="image" />
        <link rel="preload" href="/star.svg" as="image" />
        <link rel="preload" href="/main.webp" as="image" />
      </head>
      <body
        className={`${sora.variable} ${lato.variable} ${jbmono.variable} relative bg-body overflow-x-clip text-milk font-sora antialiased`}
      >
        <div
          // neden editörde gizli: mix-blend-overlay her karede alttaki hareketi yeniden harmanlıyor, editördeki plak
          // yığınının 3B animasyonu takılıyordu; kapatınca akıcılaştı. Editör yalnızca localhost'ta açılır, doku orada gerekmez
          className="absolute inset-0 z-999 w-screen h-full pointer-events-none mix-blend-overlay [body:has([data-editor])_&]:hidden"
          style={{
            background: `url("/grain.webp") repeat`,
          }}
        />
        {children}
        <Contact />
      </body>
    </html>
  );
}

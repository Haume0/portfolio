import EditorHeader from "./header";

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (process.env.NODE_ENV === "production") {
    const { notFound } = require("next/navigation");
    notFound();
  }
  // Editörün çerçevesi: kendi header'ı, altında paneller 1rem arayla; sitenin Header ve Footer'ı burada yok
  return (
    // data-editor: sitenin grain dokusu editörde gizlenir (app/layout.tsx)
    <div data-editor className="min-h-dvh">
      <EditorHeader />
      <main className="flex flex-col gap-4 px-4 pb-4 sm:px-6 sm:pb-6 md:px-8 md:pb-8">
        {children}
      </main>
    </div>
  );
}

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
    // neden --spacing: editör cubidron admin'iyle aynı ölçüde dursun (plak animasyonu aynı hızda hissettirsin).
    // Tailwind'in boşluk ve boyut sınıfları --spacing'den hesaplanır; burada cubidron'un kök font formülünün
    // (website/app/globals.css) dörtte birine eşitlenir, içerideki kutular her genişlikte cubidron'daki piksel boyutunu alır
    <div data-editor className="min-h-dvh [--spacing:4px] md:[--spacing:calc(clamp(14px,0.862vw_+_3px,20px)/4)]">
      <EditorHeader />
      {/* cubidron admin'inin sayfa kabı: max-w-[100rem], 1rem kenar */}
      <main className="mx-auto flex max-w-400 flex-col gap-4 px-4 pb-4">
        {children}
      </main>
    </div>
  );
}

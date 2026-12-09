import Footer from "@/layouts/footer";
import Header from "@/layouts/header";
import { getWorks } from "@/lib/works";
import SliderSection from "../slider-section";
import WorksIndex from "./works-index";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Works",
  description: "Everything Emin Erçoban (Haume) has designed and built: web apps, launchers, branding and UI design.",
  alternates: { canonical: "/works" },
};

export default function Works() {

  return (
    <>
      <div className="p-4 space-y-6 sm:p-6 md:p-8">
        <div className="bg-main p-4 sm:p-6 md:p-8 z-50 flex flex-col rounded-3xl w-full relative">
          <Header hideStar />
        </div>
        <WorksIndex works={getWorks()} />
      </div>
      <SliderSection />
      <Footer />
    </>
  );
}

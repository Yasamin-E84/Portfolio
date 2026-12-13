import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/content";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WorksContent } from "@/components/WorksContent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: pick(locale, "All works", "همه نمونه‌کارها"),
    description: pick(
      locale,
      "See Yasamin Soraghi’s websites, APIs, databases and technical SEO, AEO and GEO work alongside illustration, animation and video editing.",
      "پروژه‌های وب، بک‌اند، دیتابیس و بخش فنی SEO، AEO و GEO یاسمین سراقی را در کنار تصویرسازی، موشن و تدوین ببینید.",
    ),
    alternates: {
      canonical: `/${locale}/works`,
      languages: { en: "/en/works", fa: "/fa/works" },
    },
  };
}
export default async function WorksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <>
      <Header locale={locale} />
      <Suspense fallback={
        <main id="main" className="works-page">
          <header className="page-heading section-shell">
            <h1>{pick(locale, "All works", "همه نمونه‌کارها")}</h1>
          </header>
        </main>
      }>
        <WorksContent locale={locale} />
      </Suspense>
      <Footer locale={locale} />
    </>
  );
}

import { notFound } from "next/navigation";
import { isLocale, copy, siteUrl } from "@/lib/content";
import { homeAnswers } from "@/lib/home-answers";
import { Home } from "@/components/Home";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const c = copy[locale];
  return {
    title: c.role,
    description:
      locale === "en"
        ? "Yasamin Soraghi builds bilingual React and Next.js websites in Tehran. Explore live projects, compare prices and request a quote for web or creative work."
        : "یاسمین سراقی، توسعه‌دهنده فرانت‌اند در تهران. نمونه‌های سایت دوزبانه، طراحی و ویدئو را ببینید، تعرفه‌ها را مقایسه و درخواست پروژه ثبت کنید.",
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", fa: "/fa", "x-default": "/en" },
    },
    openGraph: {
      title: c.name + " — " + c.role,
      description: c.intro,
      locale: locale === "fa" ? "fa_IR" : "en_US",
      url: `${siteUrl}/${locale}`,
      images: ["/og.png"],
    },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeAnswers(locale).map(([name, text]) => ({
      "@type": "Question",
      name,
      acceptedAnswer: { "@type": "Answer", text },
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faq).replaceAll("<", "\\u003c"),
        }}
      />
      <Home locale={locale} />
    </>
  );
}

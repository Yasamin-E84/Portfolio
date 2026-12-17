import { notFound } from "next/navigation";
import { isLocale, pick } from "@/lib/content";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { services } from "@/lib/enquiry";
import { siteUrl } from "@/lib/content";
import { ProjectDesk } from "@/components/ProjectDesk";
type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const title = pick(
    locale,
    "Project pricing & timelines",
    "تعرفه و زمان تحویل پروژه",
  );
  const description = pick(
    locale,
    "Estimate the time and budget for your website, logo, illustration, 3D render, animation or video, then request a written quote from Yasamin.",
    "هزینه و زمان ساخت سایت، لوگو، تصویرسازی، رندر و انیمیشن سه‌بعدی، موشن یا تدوین را برآورد کنید و از یاسمین پیشنهاد کتبی بگیرید.",
  );
  return {
    title,
    description,
    alternates: {
      canonical: "/" + locale + "/pricing",
      languages: { en: "/en/pricing", fa: "/fa/pricing" },
    },
    openGraph: { title, description, images: ["/og.png"] },
  };
}
export default async function Pricing({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const catalog = {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    name: locale === "fa" ? "خدمات یاسمین سراقی" : "Yasamin Soraghi services",
    url: siteUrl + "/" + locale + "/pricing/",
    itemListElement: services.map((s) => ({
      "@type": "Offer",
      url: siteUrl + "/" + locale + "/pricing/?service=" + s.id,
      priceSpecification: {
        "@type": "PriceSpecification",
        minPrice: locale === "fa" ? s.irr : s.usd,
        priceCurrency: locale === "fa" ? "IRR" : "USD",
      },
      itemOffered: {
        "@type": "Service",
        name: s[locale],
        description: s.scope[locale === "fa" ? 1 : 0],
        provider: { "@id": siteUrl + "/#yasamin" },
      },
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(catalog).replaceAll("<", "\\u003c"),
        }}
      />
      <Header locale={locale} />
      <main id="main" className="desk-page">
        <ProjectDesk locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}

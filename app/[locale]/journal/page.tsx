import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { listPublications } from "@/content-engine/repository";
import { isLocale, pick, publicPath, siteUrl } from "@/lib/content";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const title = pick(locale, "Client guides", "راهنمای همکاری");
  const description = pick(locale, "Frontend guides, project case studies, carefully sourced technology notes and personal updates by Yasamin Soraghi.", "راهنماهای فرانت‌اند، مطالعه‌های موردی پروژه، یادداشت‌های منبع‌دار فناوری و به‌روزرسانی‌های شخصی یاسمین سراقی.");
  return { title, description, keywords: ["Yasamin Soraghi", "React", "Next.js", "frontend development", "technology"], alternates: { canonical: `/${locale}/journal`, languages: { en: "/en/journal", fa: "/fa/journal", "x-default": "/en/journal" } }, openGraph: { title, description, url: `${siteUrl}/${locale}/journal`, type: "website", images: ["/og.png"] }, twitter: { card: "summary_large_image", title, description, images: ["/og.png"] }, robots: { index: true, follow: true } };
}

export default async function JournalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const entries = await listPublications();
  const featured = entries.find((entry) => entry.featured) || entries[0];
  return <><Header locale={locale}/><main id="main" className="journal-page">
    <header className="page-heading section-shell journal-heading"><p className="eyebrow">{pick(locale,"FROM THE PROJECT DESK","از میز پروژه")}</p><h1>{pick(locale,"Before we build.","پیش از شروع پروژه")}</h1><p>{pick(locale,"What to prepare, how I estimate the work and how to check the result.","چه چیزهایی آماده کنیم، هزینه چطور برآورد می‌شود و نتیجه را چگونه بررسی کنیم.")}</p><a className="rss-link" href={publicPath("/feed.xml")}>RSS ↗</a></header>
    {featured && <section className="journal-feature section-shell"><div className="journal-feature-image"><Image src={featured.coverImage.startsWith("http")?featured.coverImage:publicPath(featured.coverImage || "/og.png")} alt="" fill sizes="(max-width: 760px) 100vw, 55vw"/></div><div><span className="journal-type">{featured.type === "signature-update" ? pick(locale,"Signature update","به‌روزرسانی یاسمین") : featured.category}</span><h2>{featured.title[locale]}</h2><p className="answer-first">{featured.answer[locale]}</p><p>{featured.shortDescription[locale]}</p><Link className="button button-dark" href={`/${locale}/journal/${featured.slug}`}>{pick(locale,"Read the note","خواندن یادداشت")} ↗</Link></div></section>}
    <section className="journal-grid section-shell" aria-label={pick(locale,"All field notes","همه یادداشت‌ها")}>{entries.filter(e=>e.id!==featured?.id).map((entry,index)=><article className="journal-card" key={entry.id} style={{"--tilt":`${index%3===0?-0.6:index%3===1?0.45:-0.2}deg`} as React.CSSProperties}><span>{entry.type === "signature-update" ? pick(locale,"SIGNATURE UPDATE","یادداشت ویژه") : entry.category.toUpperCase()}</span><h2><Link href={`/${locale}/journal/${entry.slug}`}>{entry.title[locale]}</Link></h2><p>{entry.shortDescription[locale]}</p><footer><time dateTime={entry.publishDate}>{new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(new Date(entry.publishDate))}</time><small>{entry.readingTime} {pick(locale,"min read","دقیقه")}</small></footer></article>)}</section>
    <div className="page-end-links section-shell"><Link className="button button-dark" href={`/${locale}/pricing`}>{pick(locale,"Estimate your project","برآورد هزینه پروژه")} ↗</Link></div>
  </main><Footer locale={locale}/></>;
}

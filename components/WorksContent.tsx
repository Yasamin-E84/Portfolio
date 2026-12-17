"use client";

import { studioServices } from "@/lib/studio";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { pick, workSubjects, threeD, type Locale } from "@/lib/content";
import { DevelopmentWork, MotionWork, VisualWork } from "./WorkSections";
import { EditingWork, PortfolioStudy } from "./WorkNotes";

export function WorksHeading({
  locale,
  category,
}: {
  locale: Locale;
  category: string;
}) {
  function filter(event: { preventDefault(): void }, id: string) {
    event.preventDefault();
    const url = new URL(window.location.href);
    if (id === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", id);
    url.hash = "";
    if (url.href !== window.location.href)
      window.history.pushState(null, "", url);
  }
  const selected =
    category === "3d"
      ? threeD
      : workSubjects.find((item) => item.id === category);
  return (
    <header className="page-heading section-shell">
      <p className="eyebrow">
        {pick(locale, "THE WORK NOTEBOOK", "دفتر نمونه‌کارها")}
      </p>
      <h1>{pick(locale, "All works", "همه نمونه‌کارها")}</h1>
      <p>
        {pick(
          locale,
          "Different tools, the same curiosity. Choose a subject to explore.",
          "ابزارهای متفاوت، همان کنجکاوی؛ یک موضوع را انتخاب کنید.",
        )}
      </p>
      <nav
        className="work-filters"
        aria-label={pick(
          locale,
          "Filter works by subject",
          "فیلتر نمونه‌کارها بر اساس موضوع",
        )}
      >
        <Link
          href={`/${locale}/works`}
          scroll={false}
          prefetch={false}
          onNavigate={(e) => filter(e, "all")}
          aria-current={category === "all" ? "page" : undefined}
        >
          {pick(locale, "All", "همه")}
        </Link>
        {(category === "3d" ? [...workSubjects, threeD] : workSubjects).map(
          (planet) => (
            <Link
              key={planet.id}
              href={`/${locale}/works?category=${planet.id}`}
              scroll={false}
              prefetch={false}
              onNavigate={(e) => filter(e, planet.id)}
              aria-current={category === planet.id ? "page" : undefined}
            >
              {planet.id === "seo"
                ? pick(
                    locale,
                    "Technical SEO · AEO · GEO",
                    "بخش فنی SEO، AEO و GEO",
                  )
                : pick(locale, planet.en, planet.fa)}
            </Link>
          ),
        )}
      </nav>
      <p className="filter-summary" role="status">
        {pick(locale, "Showing: ", "نمایش: ")}
        {selected
          ? pick(locale, selected.en, selected.fa)
          : pick(locale, "all subjects", "همه موضوع‌ها")}
      </p>
    </header>
  );
}
export function WorksContent({ locale }: { locale: Locale }) {
  const searchParams = useSearchParams();
  const category =
    [...workSubjects, threeD].find(
      (item) => item.id === searchParams.get("category"),
    )?.id || "all";
  const show = (id: string) => category === "all" || category === id;
  const studio = studioServices.find((service) => service.id === category);
  return (
    <main id="main" className="works-page">
      <WorksHeading locale={locale} category={category} />
      {category === "3d" && (
        <>
          <nav
            className="section-shell studio-quote chart-choices"
            aria-label={threeD[locale]}
          >
            {studioServices
              .filter((s) => s.id.startsWith("3d-"))
              .map((service) => (
                <Link
                  key={service.id}
                  className="text-link"
                  prefetch={false}
                  href={`/${locale}/pricing?service=${service.id}`}
                >
                  {pick(locale, "Estimate for ", "برآورد هزینهٔ ")}
                  {service[locale]} ↗
                </Link>
              ))}
          </nav>
          <VisualWork locale={locale} subject="3d-render" />
          <MotionWork locale={locale} subject="3d-animation" />
        </>
      )}
      {studio && (
        <div className="section-shell studio-quote">
          <Link
            prefetch={false}
            className="text-link"
            href={"/" + locale + "/pricing?service=" + category}
          >
            {pick(locale, "Get an estimate", "برآورد هزینه")} ↗
          </Link>
        </div>
      )}
      {show("frontend") && <DevelopmentWork locale={locale} />}
      {(category === "all" ||
        ["backend", "database", "seo"].includes(category)) && (
        <PortfolioStudy locale={locale} category={category} />
      )}
      {(show("visual") || category === "logo" || category === "3d-render") && (
        <VisualWork
          key={"art-" + category}
          locale={locale}
          subject={category}
        />
      )}
      {(show("motion") || category === "3d-animation") && (
        <MotionWork
          key={"motion-" + category}
          locale={locale}
          subject={category}
        />
      )}
      {show("editing") && <EditingWork locale={locale} />}
      <aside className="more-work section-shell">
        <p className="hand-note">
          {pick(locale, "More samples on GitHub", "نمونه‌های بیشتر در گیت‌هاب")}
        </p>
        <a
          className="text-link"
          href="https://github.com/Yasamin-E84"
          target="_blank"
          rel="noreferrer"
        >
          Yasamin-E84 ↗
        </a>
      </aside>
    </main>
  );
}

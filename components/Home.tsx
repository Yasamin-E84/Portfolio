"use client";

import {preload} from "react-dom";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { copy, pick, publicPath, type Locale } from "@/lib/content";
import { homeAnswers } from "@/lib/home-answers";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Solar } from "./Solar";
import { NotebookStudy } from "./NotebookStudy";
import { ContactSection } from "./ContactSection";
import { usePortfolioContent } from "./PortfolioContent";
export function Home({ locale }: { locale: Locale }) {
  preload(publicPath("/media/deep-space.webp"), {as:"image",fetchPriority:"high"});
  const c = copy[locale];
  const managed = usePortfolioContent();
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = hero.current;
    if (!section || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      section.toggleAttribute("data-in-view", entry.isIntersecting);
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <Header locale={locale} cosmic />
      <main id="main">
        {" "}
        <section ref={hero} className="hero" id="universe">
          <h1 className="sr-only">
            {c.name} —{" "}
            {pick(
              locale,
              "Developer & Visual Creator: eight worlds of work",
              "توسعه‌دهنده و خالق آثار بصری: هشت جهان کاری",
            )}
          </h1>
          <Solar locale={locale} />
          <a className="cosmic-explore" href="#notebook">
            {pick(locale, "Open the notebook", "دفتر را ورق بزن")}{" "}
            <span aria-hidden="true">↓</span>
          </a>
        </section>
        <section className="notebook-introduction" id="notebook">
          <div className="hero-top">
            <div className="hero-copy">
              <p className="eyebrow">{managed.profile.eyebrow[locale]}</p>
              <h2>
                {managed.profile.headline[locale]}
                <br />
                <em>{managed.profile.headlineAccent[locale]}</em>
              </h2>
              <p className="hero-intro">{managed.profile.intro[locale]}</p>
              {managed.settings.openToWork && <p className="availability-note"><i />{managed.profile.availability[locale]}<span>{managed.profile.location[locale]}</span></p>}
              <div className="hero-actions">
                <Link className="button button-dark" href={`/${locale}/works`}>
                  {c.explore}
                  <span aria-hidden="true">↘</span>
                </Link>
                <Link className="text-link" href={`/${locale}/pricing`}>
                  {pick(locale,"Get an estimate","برآورد هزینه")} ↗
                </Link>
              </div>
            </div>
            <div className="hero-margin-note" aria-hidden="true">
              <NotebookStudy />
              <span>01 — 07</span>
              <i>code · create · connect</i>
              <svg viewBox="0 0 110 65">
                <path d="M2 4 Q 100 0 82 57 M70 47 L82 58 L93 47" />
              </svg>
            </div>
          </div>
        </section>
        <div className="notebook-directory section-shell">
          <Link className="directory-note" href={`/${locale}/works`}>
            <span className="hand-note">01</span>
            <h2>{pick(locale, "The work notebook", "دفتر نمونه‌کارها")}</h2>
            <p>
              {pick(
                locale,
                "Browse development, illustration, motion and editing by subject.",
                "نمونه‌کارهای توسعه وب، تصویرسازی، موشن و تدوین را بر اساس موضوع ببینید.",
              )}
            </p>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link className="directory-note" href={`/${locale}/pricing`}>
            <span className="hand-note">02</span>
            <h2>{pick(locale, "Pricing & timelines", "هزینه و زمان تحویل")}</h2>
            <p>{pick(locale, "Choose a service, estimate the cost and follow your project from brief to delivery.", "خدمت مورد نظر را انتخاب کنید، هزینه را تخمین بزنید و از ثبت درخواست تا تحویل، پروژه را پیگیری کنید.")}</p>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link className="directory-note" href={`/${locale}/about`}>
            <span className="hand-note">03</span>
            <h2>{c.nav[2]}</h2>
            <p>
              {pick(
                locale,
                "My background, the tools I work with, and what I am learning next.",
                "مسیر من، ابزارهایی که با آن‌ها کار می‌کنم و چیزهایی که یاد می‌گیرم.",
              )}
            </p>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <section className="section-shell client-answers">
          <h2>{pick(locale,"Working together","همکاری با من")}</h2>
          {homeAnswers(locale).map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          <Link className="text-link" href={"/"+locale+"/pricing"}>{pick(locale,"Compare packages","مقایسه بسته‌ها")} ↗</Link>
        </section>
        <ContactSection locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}

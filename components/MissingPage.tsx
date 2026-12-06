"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { copy, type Locale } from "@/lib/content";
import { DocumentLocale } from "./DocumentLocale";
import { Footer } from "./Footer";
import { Header } from "./Header";

const subscribe = () => () => {};
const fallbackLocale = (): Locale => "en";
const getLocale = (): Locale => {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const path = window.location.pathname;
  const route = basePath && path.startsWith(`${basePath}/`) ? path.slice(basePath.length) : path;
  return route.split("/")[1] === "fa" ? "fa" : "en";
};

export function MissingPage() {
  const locale = useSyncExternalStore(subscribe, getLocale, fallbackLocale);
  const c = copy[locale];
  return (
    <div lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} data-locale={locale}>
      <DocumentLocale locale={locale} />
      <Header locale={locale} />
      <main id="main" className="message-page section-shell">
        <div className="lost-planet" aria-hidden="true" />
        <p className="eyebrow">{locale === "fa" ? "۴۰۴ · خارج از مدار" : "404 · OUTSIDE THE ORBIT"}</p>
        <h1>{c.lostTitle}</h1>
        <p>{c.lostText}</p>
        <div className="hero-actions">
          <Link className="button button-dark" href={`/${locale}`}>{c.back}</Link>
          <Link className="text-link" href={`/${locale}/works`}>{c.explore}</Link>
          <Link className="text-link" href={`/${locale}#contact`}>{c.contact}</Link>
        </div>
      </main>
      <Footer locale={locale} />
    </div>
  );
}

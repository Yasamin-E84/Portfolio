"use client";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { copy, type Locale } from "@/lib/content";
import { trackPortfolioEvent } from "@/lib/analytics-client";
export function Consent({ locale }: { locale: Locale }) {
  const [choice, setChoice] = useState<string | null | undefined>(undefined),
    [open, setOpen] = useState(false),
    pathname = usePathname(),
    c = copy[locale];
  const [slot, setSlot] = useState<Element | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setSlot(document.querySelector(".hero[data-in-view] #chart-privacy"));
        const saved = localStorage.getItem("ys-analytics");
        setChoice(saved);
        setOpen(!saved);
      } catch {
        setChoice(null);
        setOpen(true);
      }
    }, 2000);
    function show() {
      setSlot(null);
      setOpen(true);
    }
    window.addEventListener("ys-consent", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("ys-consent", show);
    };
  }, []);
  useEffect(() => {
    if (!/^\/(en|fa)(\/|$)/.test(pathname)) return;
    trackPortfolioEvent("page_view", pathname, locale);
  }, [locale, pathname]);
  function choose(value: string) {
    try {
      localStorage.setItem("ys-analytics", value);
    } catch {}
    setChoice(value);
    setOpen(false);
  }
  if (!open) return null;
  const note = (
    <aside className="cookie-note" aria-labelledby="cookie-title">
      <span className="paper-pin" aria-hidden="true" />
      <button
        className="cookie-close"
        onClick={() => {
          if (choice) setOpen(false);
          else choose("no");
        }}
        aria-label={c.close}
      >
        ×
      </button>
      <h2 id="cookie-title">{c.cookieTitle}</h2>
      <p>
        {c.cookieText} <Link href={`/${locale}/privacy`}>{c.privacy}</Link>
      </p>
      <div>
        <button onClick={() => choose("yes")} className="small-button">
          {c.accept}
        </button>
        <button onClick={() => choose("no")} className="text-button">
          {c.reject}
        </button>
      </div>
    </aside>
  );
  return slot ? createPortal(note, slot) : note;
}
export function CookiePreferences({ locale }: { locale: Locale }) {
  return (
    <button
      className="text-button"
      onClick={() => window.dispatchEvent(new Event("ys-consent"))}
    >
      {copy[locale].cookieSettings}
    </button>
  );
}

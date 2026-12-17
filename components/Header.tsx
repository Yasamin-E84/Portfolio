"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { copy, publicPath, type Locale } from "@/lib/content";
export function ThemeSwitch({
  locale,
  large = false,
}: {
  locale: Locale;
  large?: boolean;
}) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const sync = () =>
      setTheme(
        document.documentElement.dataset.theme === "dark" ? "dark" : "light",
      );
    sync();
    window.addEventListener("ys-theme", sync);
    return () => window.removeEventListener("ys-theme", sync);
  }, []);
  function toggle() {
    const currentTheme =
      document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;
    setTheme(nextTheme);
    try {
      localStorage.setItem("ys-theme", nextTheme);
    } catch {}
    window.dispatchEvent(new Event("ys-theme"));
  }
  return (
    <button
      className={`theme-switch${large ? " theme-switch-large" : ""}`}
      type="button"
      role="switch"
      aria-checked={theme === "dark"}
      onClick={toggle}
      aria-label={
        locale === "en" ? "Toggle light and dark theme" : "تغییر تم روشن و تیره"
      }
    >
      <img
        className="theme-day" loading={large?"lazy":"eager"}
        src={publicPath(large ? "/media/theme/lightYasi.svg" : "/media/thumbs/lightYasi.webp")}
        alt=""
      />
      <img
        className="theme-night" loading={large?"lazy":"eager"}
        src={publicPath(large ? "/media/theme/darkYasi.svg" : "/media/thumbs/darkYasi.webp")}
        alt=""
      />
      <span className="theme-thumb">
        <img
          className="sun-icon"
          src={publicPath("/media/theme/sunHandle.svg")}
          alt=""
        />
        <img
          className="moon-icon"
          src={publicPath("/media/theme/moonHandle.svg")}
          alt=""
        />
      </span>
    </button>
  );
}
export function Header({
  locale,
  cosmic = false,
}: {
  locale: Locale;
  cosmic?: boolean;
}) {
  const c = copy[locale],
    pathname = usePathname();
  const other = locale === "en" ? "fa" : "en";
  function remember() {
    document.cookie = `ys-locale=${other};path=/;max-age=31536000;SameSite=Lax`;
    try {
      localStorage.setItem("ys-locale", other);
    } catch {}
  }
  return (
    <>
      <a className="skip-link" href="#main">
        {locale === "en" ? "Skip to content" : "رفتن به محتوا"}
      </a>
      <header className={`site-header${cosmic ? " cosmic-header" : ""}`}>
        <Link className="identity" href={`/${locale}`} aria-label={c.name}>
          <img
            src={publicPath("/media/thumbs/ys-logo.webp")}
            width="46"
            height="46"
            alt="YS"
          />
          <span>
            Yasamin<span className="identity-surname"> Soraghi</span>
            <small>
              {locale === "en"
                ? "DEVELOPER & VISUAL CREATOR"
                : "توسعه‌دهنده و خالق آثار بصری"}
            </small>
          </span>
        </Link>
        <nav aria-label={locale === "en" ? "Main navigation" : "منوی اصلی"}>
          {[
            `/${locale}`,
            `/${locale}/works`,
            `/${locale}/pricing`,
            `/${locale}/about`,
            `/${locale}#contact`,
          ].map((href, i) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              {i === 2 ? (locale === "fa" ? "تعرفه‌ها" : "Pricing") : c.nav[i > 2 ? i - 1 : i]}
            </Link>
          ))}
        </nav>
        <div className="header-tools">
          <Link className="client-login" href={`/${locale}/client`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="7" r="4"/><path d="M4 21c.1-10 16-10 16 0Z"/></svg>
            {locale==="fa"?"ورود مشتری":"Client login"}
          </Link>
          <a
            className="locale-switch"
            href={publicPath(
              /^\/(en|fa)(\/|$)/.test(pathname)
                ? pathname.replace(/^\/(en|fa)/, `/${other}`)
                : `/${other}`,
            )}
            onClick={(event) => {
              remember();
              event.currentTarget.search = window.location.search;
              event.currentTarget.hash = window.location.hash;
            }}
            lang={other}
          >
            {other === "fa" ? "فا" : "EN"}
            <span aria-hidden="true"> ↗</span>
          </a>
          <ThemeSwitch locale={locale} />
        </div>
      </header>
    </>
  );
}

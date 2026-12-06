"use client";

import { useState } from "react";
import Link from "next/link";
import { pick, publicPath, type Locale } from "@/lib/content";
import { trackPortfolioEvent } from "@/lib/analytics-client";
import { Video } from "./Media";
import { ProjectModal, type GalleryItem } from "./ProjectModal";

const rwbyEdits = [
  ["this-life-is-mine", "This Life Is Mine", "Weiss character study", "روایت شخصیت وایس"],
  ["the-triumph", "The Triumph", "Ensemble action montage", "مونتاژ اکشن گروهی"],
  ["time-to-say-goodbye", "Time to Say Goodbye", "Lyric timing and typography", "هماهنگی متن ترانه و تایپوگرافی"],
  ["lets-just-live", "Let’s Just Live", "Character and story montage", "مونتاژ شخصیت و داستان"],
  ["die", "Die", "Action and movement", "اکشن و حرکت"],
  ["divide", "Divide", "Combat montage", "مونتاژ نبرد"],
  ["tragedies", "Tragedies", "Dramatic story montage", "مونتاژ روایی دراماتیک"],
  ["red-like-roses-ii", "Red Like Roses II", "Character montage", "مونتاژ شخصیت‌ها"],
  ["this-will-be-the-day", "This Will Be the Day", "Volume 1 retrospective", "مروری بر فصل اول"],
] as const;

export function PortfolioStudy({
  locale,
  category,
}: {
  locale: Locale;
  category: string;
}) {
  const descriptions = {
    backend: [
      "A small, real contact endpoint with request validation, structured errors and abuse protection. My focus here is learning reliable server-side fundamentals.",
      "یک API تماس واقعی و کوچک با اعتبارسنجی درخواست، خطاهای ساختاریافته و محدودسازی سوءاستفاده؛ تمرکز من در این بخش تقویت مبانی قابل‌اتکای سمت سرور است.",
    ],
    database: [
      "Private contact-message storage with parameterized queries, a small schema, migrations and atomic rate limits. A practical database example inside this portfolio.",
      "ذخیره خصوصی پیام‌های تماس با کوئری‌های پارامتری، اسکیمای کوچک، مایگریشن و محدودیت اتمیک درخواست؛ نمونه‌ای کاربردی از پایگاه داده در همین پورتفولیو.",
    ],
    seo: [
      "Localized metadata, canonical and language-alternate links, semantic markup, sitemap, robots and compressed media. These are implemented in the website you are browsing.",
      "متادیتای دوزبانه، لینک کنونیکال و زبان‌های جایگزین، HTML معنایی، نقشه سایت، robots و رسانه‌های فشرده؛ این موارد در سایتی که می‌بینید پیاده‌سازی شده‌اند.",
    ],
    all: [
      "This portfolio connects a bilingual, interactive interface to a validated contact endpoint and a small private database. It is also a study in semantic structure and technical SEO.",
      "این پورتفولیو یک رابط تعاملی دوزبانه را به API تماس با اعتبارسنجی و پایگاه داده خصوصی کوچک متصل می‌کند؛ در کنار آن، تمرینی در ساختار معنایی و سئوی فنی است.",
    ],
  };
  const text =
    descriptions[category as keyof typeof descriptions] || descriptions.all;
  return (
    <section className="section-shell implementation-study">
      <div className="implementation-grid">
        <article className="directory-note">
          <p className="eyebrow">
            NEXT.JS /{" "}
            {category === "all" ? "FULL STACK" : category.toUpperCase()}
          </p>
          <h2>{pick(locale, "The portfolio itself", "خودِ این پورتفولیو")}</h2>
          <p>{pick(locale, text[0], text[1])}</p>
          <div className="tech-chips">
            <span>Next.js</span>
            <span>TypeScript</span>
            <span>SQLite / D1</span>
            <span>Zod</span>
          </div>
          <div className="project-links">
            <a
              className="text-link"
              href="https://github.com/Yasamin-E84/Portfolio"
              target="_blank"
              rel="noreferrer"
            >
              {pick(locale, "View the implementation", "دیدن پیاده‌سازی")} ↗
            </a>
            <Link className="text-link" href={`/${locale}#contact`}>
              {pick(locale, "Try the contact form", "فرم تماس را ببینید")} ↗
            </Link>
          </div>
        </article>
        <article className="directory-note">
          <p className="eyebrow">NEXT.JS / PLATFORM BACKEND</p>
          <h2>Foryxo Menu</h2>
          <p>
            {pick(
              locale,
              "A production-scale digital-menu platform with authentication, menu publishing, orders, quotes, invoices, payments, uploads, role-based dashboards and database migrations. The public Pages edition shows the real interface; the repository contains the server and data layers.",
              "پلتفرم منوی دیجیتال با احراز هویت، انتشار منو، سفارش‌ها، پیش‌فاکتور، صورت‌حساب، پرداخت، آپلود، داشبوردهای نقش‌محور و مایگریشن پایگاه داده. نسخه عمومی Pages رابط واقعی را نشان می‌دهد و لایه‌های سرور و داده در مخزن پروژه قرار دارند.",
            )}
          </p>
          <div className="tech-chips">
            <span>Next.js</span>
            <span>Drizzle ORM</span>
            <span>PostgreSQL</span>
            <span>REST APIs</span>
          </div>
          <div className="project-links">
            <a
              className="text-link"
              href="https://github.com/Foryxo/foryxo-menu"
              target="_blank"
              rel="noreferrer"
            >
              {pick(locale, "View the full-stack source", "دیدن کد فول‌استک")} ↗
            </a>
            <a
              className="text-link"
              href="https://foryxo.github.io/foryxo-menu/"
              target="_blank"
              rel="noreferrer"
            >
              {pick(locale, "Open the public interface", "دیدن رابط عمومی")} ↗
            </a>
          </div>
        </article>
      </div>
    </section>
  );
}
export function EditingWork({ locale }: { locale: Locale }) {
  const [activeEdit, setActiveEdit] = useState<number | null>(null);
  const gallery: GalleryItem[] = rwbyEdits.map(([id, title, en, fa]) => ({
    kind: "video",
    src: publicPath(`/media/video/rwby/${id}.mp4`),
    poster: publicPath(`/media/video/rwby/${id}.webp`),
    title,
    note: pick(locale, en, fa),
  }));
  function openEdit(index: number) {
    setActiveEdit(index);
    trackPortfolioEvent("video_view", `rwby-${rwbyEdits[index][0]}`, locale);
  }
  return (
    <section className="section-shell editing-work">
      <header className="section-heading">
        <p className="eyebrow">CAPCUT / SOCIAL EDITING</p>
        <h2>{pick(locale, "Cut to the story.", "تدوین، برای روایت.")}</h2>
        <p>
          {pick(
            locale,
            "I edit Instagram content for CodeOceans and Dr. Soraghi: pacing, captions, transitions and short-form storytelling. You can see my editing work on their Instagram pages.",
            "برای صفحه‌های اینستاگرام CodeOceans و دکتر سراقی تدوین می‌کنم: ریتم، زیرنویس، ترنزیشن و روایت کوتاه. نمونه‌های تدوین من را می‌توانید در صفحه‌های اینستاگرام آن‌ها ببینید.",
          )}
        </p>
      </header>
      <div className="instagram-studies">
        <article className="directory-note">
          <h3>CodeOceans</h3>
          <p>
            {pick(
              locale,
              "Programming and educational short-form content.",
              "محتوای کوتاه آموزشی و برنامه‌نویسی.",
            )}
          </p>
          <a
            className="text-link"
            href="https://www.instagram.com/codeoceans/"
            target="_blank"
            rel="noreferrer"
          >
            @codeoceans ↗
          </a>
        </article>
        <article className="directory-note">
          <h3>{pick(locale, "Dr. Soraghi", "دکتر سراقی")}</h3>
          <p>
            {pick(
              locale,
              "Editing for the doctor’s Instagram page.",
              "تدوین برای صفحه اینستاگرام دکتر.",
            )}
          </p>
          <a
            className="text-link"
            href="https://www.instagram.com/drsoraghi/"
            target="_blank"
            rel="noreferrer"
          >
            @drsoraghi ↗
          </a>
        </article>
      </div>
      <section className="directory-note rwby-studies" aria-labelledby="rwby-title">
        <h3 id="rwby-title">{pick(locale, "RWBY · Fan editing studies", "RWBY · تمرین‌های تدوین هواداری")}</h3>
        <p>{pick(locale, "Independent fan edits by Yasamin Soraghi, using footage and music from RWBY. Choose a preview to play it and browse the collection.", "تدوین‌های مستقل هواداری از یاسمین سراقی با استفاده از تصویر و موسیقی مجموعهٔ RWBY. برای پخش و مرور مجموعه، یک پیش‌نمایش را انتخاب کنید.")}</p>
        <div className="motion-grid">
          {gallery.map((edit, index) => <Video
            key={rwbyEdits[index][0]}
            file={`rwby-${rwbyEdits[index][0]}`}
            poster={edit.poster}
            title={edit.title}
            note={edit.note ?? ""}
            locale={locale}
            onOpen={() => openEdit(index)}
          />)}
        </div>
        <a className="text-link" href="mailto:yasaminsoraghi@gmail.com">{pick(locale, "Ask about freelance editing", "پرسش درباره همکاری تدوین")} ↗</a>
        {activeEdit !== null && <ProjectModal
          items={gallery}
          activeIndex={activeEdit}
          setActiveIndex={openEdit}
          onClose={() => setActiveEdit(null)}
          locale={locale}
        />}
      </section>
    </section>
  );
}

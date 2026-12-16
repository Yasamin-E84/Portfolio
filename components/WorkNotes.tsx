"use client";

import { emailDraft } from "@/lib/enquiry";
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
      "The portfolio pairs clear, visible answers with linked Person, Service and Article data. Canonical URLs, language alternates and a sitemap help search engines identify the right page for each language.",
      "در پورتفولیو پاسخ‌های روشن را با داده‌های ساختاریافته شخص، خدمات و مقاله همراه کرده‌ام. لینک‌های زبان‌های جایگزین، آدرس اصلی و نقشه سایت به تشخیص صفحه درست در هر زبان کمک می‌کنند.",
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
            {category === "all" ? "FULL STACK" : category==="seo"?"TECHNICAL SEO · AEO · GEO":category.toUpperCase()}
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
        {category!=="all" && <article className="directory-note">
          <p className="eyebrow">{category==="seo"?"TECHNICAL SEO · AEO · GEO":category==="database"?"PRISMA / POSTGRESQL":"NEXT.JS / BOOKING"}</p>
          <h2>{pick(locale,"Dr. Soraghi","دکتر سراقی")}</h2>
          <p>{category==="seo"?pick(locale,"The Persian and English clinic pages identify the physician and procedures with structured data. Breadcrumbs, canonical URLs and language links connect the guides to the right clinic and language.","در وب‌سایت دوزبانه، پزشک و روش‌های درمانی با داده‌های ساختاریافته معرفی می‌شوند. مسیر راهنما، آدرس اصلی و لینک‌های زبان به تشخیص صفحه و زبان درست کمک می‌کنند."):category==="backend"?pick(locale,"The appointment flow connects available times to booking requests and deposit handling. Patients can start in either language and follow the same steps.","مسیر نوبت‌گیری از دریافت زمان‌های آزاد به ثبت درخواست و پرداخت بیعانه متصل است. این مراحل به هر دو زبان در دسترس‌اند."):pick(locale,"Prisma and PostgreSQL support the clinic’s appointment records, available times and deposit status. The public interface shows patients which times they can book.","در این سامانه زمان‌های آزاد، نوبت‌ها و وضعیت بیعانه با Prisma و PostgreSQL مدیریت می‌شوند. مراجعه‌کنندگان می‌توانند زمان قابل رزرو را ببینند.")}</p>
          <div className="tech-chips">{(category==="seo"?["Physician","MedicalProcedure","BreadcrumbList"]:["Next.js","Prisma","PostgreSQL"]).map(v=><span key={v}>{v}</span>)}</div>
          <a className="text-link" target="_blank" rel="noreferrer" href={locale==="en"?"https://drsoraghi.com/en":"https://drsoraghi.com/"}>{pick(locale,"Visit the clinic website","مشاهده وب‌سایت مطب")} ↗</a>
        </article>}
        {category!=="seo" && <article className="directory-note">
          <p className="eyebrow">NEXT.JS / PLATFORM BACKEND</p>
          <h2>Foryxo Menu</h2>
          <p>
            {pick(
              locale,
              "A digital-menu platform with authentication, menu publishing, orders, quotes, invoices, payments, uploads, role-based dashboards and database migrations. The repository includes the server and data layers.",
              "پلتفرم منوی دیجیتال با احراز هویت، انتشار منو، سفارش‌ها، پیش‌فاکتور، صورت‌حساب، پرداخت، آپلود، داشبوردهای نقش‌محور و مایگریشن پایگاه داده. لایه‌های سرور و داده در مخزن پروژه قرار دارند.",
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
              href="https://foryxo-menu.pages.dev/"
              target="_blank"
              rel="noreferrer"
            >
              {pick(locale, "Open the public interface", "دیدن رابط عمومی")} ↗
            </a>
          </div>
        </article>}
      </div>
    </section>
  );
}
export function EditingWork({ locale }: { locale: Locale }) {
  const [activeEdit, setActiveEdit] = useState<number | null>(null);
  const gallery: GalleryItem[] = rwbyEdits.map(([id, title, en, fa]) => ({
    kind: "video",
    src: `https://yasamin-e84.github.io/Portfolio/media/video/rwby/${id}.mp4?preview=orbit-2`,
    poster: publicPath(`/media/video/rwby/${id}.webp?preview=orbit-2`),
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
        <a className="text-link" href={emailDraft(locale)}>{pick(locale, "Ask about freelance editing", "پرسش درباره همکاری تدوین")} ↗</a>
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

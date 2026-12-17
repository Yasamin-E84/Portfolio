"use client";

import {previewUrl} from "@/lib/preview-url";
import {artworkSubject,motionSubject,studioServices} from "@/lib/studio";
import { useState } from "react";
import { copy, pick, type Locale } from "@/lib/content";
import { Artwork, Video } from "./Media";
import {
  ProjectModal,
  type GalleryItem,
} from "./ProjectModal";
import { ThemeSwitch } from "./Header";
import { usePortfolioContent } from "./PortfolioContent";
import { plainArtworkSource, resolvePortfolioUrl } from "@/lib/portfolio-config";
import { trackPortfolioEvent } from "@/lib/analytics-client";

function projectPreviewSource(project: { imageUrl: string; desktopImageUrl?: string; mobileImageUrl?: string }, mode: "desktop" | "mobile") {
  return mode === "mobile"
    ? project.mobileImageUrl || project.desktopImageUrl || project.imageUrl
    : project.desktopImageUrl || project.imageUrl;
}

function ProjectDevicePreview({ project, locale }: {
  project: { name: string; imageUrl: string; desktopImageUrl?: string; mobileImageUrl?: string; liveUrl: string };
  locale: Locale;
}) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
  const desktop = resolvePortfolioUrl(projectPreviewSource(project, "desktop"), basePath);
  const mobile = resolvePortfolioUrl(projectPreviewSource(project, "mobile"), basePath);
  let host = pick(locale, "local build", "پروژه محلی");
  if (project.liveUrl) {
    try { host = new URL(project.liveUrl).hostname; } catch { host = pick(locale, "live preview", "پیش‌نمایش آنلاین"); }
  }
  const fallback = <span className="device-placeholder"><b>{project.name}</b><small>{pick(locale, "Preview coming soon", "پیش‌نمایش به‌زودی")}</small></span>;
  return <span className="project-device-stage">
    <span className="desktop-device" aria-hidden="true">
      <span className="desktop-device-bar"><i/><i/><i/><small>{host}</small></span>
      <span className="desktop-device-screen">{desktop ? <img draggable={false} onContextMenu={(e) => e.preventDefault()} src={previewUrl(desktop)} decoding="async" alt="" loading="lazy"/> : fallback}</span>
      <span className="desktop-device-foot"/>
    </span>
    <span className="mobile-device" aria-hidden="true">
      <span className="mobile-device-speaker"/>
      <span className="mobile-device-screen">{mobile ? <img draggable={false} onContextMenu={(e) => e.preventDefault()} src={previewUrl(mobile)} decoding="async" alt="" loading="lazy"/> : fallback}</span>
      <span className="mobile-device-home"/>
    </span>
    <span className="sr-only">{`${project.name} — ${pick(locale, "interface preview", "پیش‌نمایش رابط کاربری")}`}</span>
  </span>;
}
export function DevelopmentWork({ locale }: { locale: Locale }) {
  const c = copy[locale];
  const managed = usePortfolioContent();
  const managedProjects = managed.projects.filter((project) => project.visible).map(project =>
    project.id === "dr-soraghi" && project.liveUrl === "https://drsoraghi.com/" && locale === "en"
      ? {...project,liveUrl: "https://drsoraghi.com/en"} : project);
  const [activeProject, setActiveProject] = useState<number | null>(null);
  const projectGallery: GalleryItem[] = managedProjects.map((project) => ({
    kind: project.liveUrl && project.id !== "dr-soraghi" ? "website" : "image",
    src: resolvePortfolioUrl(projectPreviewSource(project, "desktop"), process.env.NEXT_PUBLIC_BASE_PATH || ""),
    liveUrl: project.liveUrl,
    title: project.name,
    note: project.summary[locale],
    description: `${project.description[locale]}\n\n${pick(locale,"Role","نقش")}: ${project.role[locale]} · ${pick(locale,"Result","نتیجه")}: ${project.result[locale]}`,
    tags: project.tags,
    links: [
      ...(project.repoUrl ? [{
        label: c.source,
        href: project.repoUrl,
      }] : []),
      ...(project.liveUrl ? [{ label: c.demo, href: project.liveUrl }] : []),
      ...(project.assetUrl ? [{ label: pick(locale,"Download project","دریافت پروژه"), href: project.assetUrl }] : []),
    ],
  }));
  return (
    <section className="work-section section-shell" id="projects">
      <header className="section-heading">
        <p className="eyebrow">{c.workEyebrow}</p>
        <h2>{c.workTitle}</h2>
        <p>{c.workIntro}</p>
      </header>
      <div className="project-notebook">
        {managedProjects.map((p, index) => (
          <article
            className={`project-sheet ${p.featured ? "featured-project" : ""}`}
            key={p.id}
          >
            <button
              type="button"
              className="project-preview"
              onClick={() => {setActiveProject(index);trackPortfolioEvent("project_view",p.id,locale)}}
              aria-label={`${c.imageOpen}: ${p.name}`}
            >
              <span className="paper-tape" />
              <ProjectDevicePreview project={p} locale={locale}/>
              <span className="preview-arrow" aria-hidden="true">
                ↗
              </span>
            </button>
            <div className="project-notes">
              <span className="project-counter">
                {String(index + 1).padStart(2, "0")} / DEVELOPMENT
              </span>
              <h3>{p.name}</h3>
              <h4>{p.summary[locale]}</h4>
              <p>{p.description[locale]}</p>
              <dl className="project-impact"><div><dt>{pick(locale,"Role","نقش")}</dt><dd>{p.role[locale]}</dd></div><div><dt>{pick(locale,"Result","نتیجه")}</dt><dd>{p.result[locale]}</dd></div></dl>
              <div className="tech-chips">
                {p.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <p className="project-status">
                {p.status[locale]}
              </p>
              <div className="project-links">
                {p.repoUrl && <a
                  className="text-link"
                  href={p.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {c.source} ↗
                </a>}
                {p.liveUrl && (
                  <a
                    className="text-link"
                    href={p.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {c.demo} ↗
                  </a>
                )}
                {p.assetUrl && <a className="text-link" href={p.assetUrl} target="_blank" rel="noreferrer">{pick(locale,"Download project","دریافت پروژه")} ↗</a>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {activeProject !== null && (
        <ProjectModal
          items={projectGallery}
          activeIndex={activeProject}
          setActiveIndex={(index)=>{setActiveProject(index);trackPortfolioEvent("project_view",managedProjects[index]?.id||"unknown",locale)}}
          onClose={() => setActiveProject(null)}
          locale={locale}
        />
      )}
      <aside className="margin-project">
        <span className="hand-note">
          {pick(locale, "also on my desk", "روی میز کار من")}
        </span>
        <div>
          <h3>Foryxo Menu</h3>
          <p>
            {pick(
              locale,
              "A separate full-stack digital-menu project built with Next.js and a database. The source is on the Foryxo account.",
              "پروژه مستقل منوی دیجیتال فول‌استک با Next.js و پایگاه داده. کد پروژه در حساب Foryxo در دسترس است.",
            )}
          </p>
          <a
            className="text-link"
            href="https://github.com/Foryxo/foryxo-menu"
            target="_blank"
            rel="noreferrer"
          >
            {c.source} ↗
          </a>
        </div>
      </aside>
      <aside className="theme-study" aria-labelledby="theme-study-title">
        <div>
          <p className="eyebrow">INTERACTION STUDY / UI DETAIL</p>
          <h3 id="theme-study-title">
            {pick(
              locale,
              "Day and night, drawn into one control.",
              "روز و شب، در یک کنترل طراحی‌شده.",
            )}
          </h3>
          <p>
            {pick(
              locale,
              "A larger working edition of this portfolio’s own theme switch. It uses the exact same artwork, motion and saved preference as the control in the header.",
              "نسخه بزرگ و فعالِ کلید تغییر تم همین پورتفولیو؛ با همان تصویرسازی، حرکت و ذخیره انتخابی که در سربرگ استفاده شده است.",
            )}
          </p>
        </div>
        <div className="theme-study-control">
          <span className="hand-note">
            {pick(locale, "try the switch", "کلید را امتحان کنید")}
          </span>
          <ThemeSwitch locale={locale} large />
        </div>
      </aside>
    </section>
  );
}
export function VisualWork({ locale,subject="all" }: { locale: Locale;subject?:string }) {
  const c = copy[locale];
  const managed = usePortfolioContent();
  const works = managed.artworks.filter((item) => item.visible && (subject==="all" || artworkSubject(item.category)===subject));
  const studio=studioServices.find(service=>service.id===subject);
  const [activeArtwork, setActiveArtwork] = useState<string | null>(null);
  const activeIndex = works.findIndex(({ id }) => id === activeArtwork);
  const gallery: GalleryItem[] = works.map((item) => ({
    kind: "image",
    src: resolvePortfolioUrl(plainArtworkSource(item), process.env.NEXT_PUBLIC_BASE_PATH || ""),
    title: item.title[locale], note: item.note[locale], tags: [item.category],
  }));
  const card = (item: (typeof works)[number], index: number, wide = false) => <Artwork
    key={item.id} file={item.id} src={gallery[index].src}
    title={item.title[locale]} note={item.note[locale]} locale={locale} wide={wide}
    onOpen={() => {setActiveArtwork(item.id);trackPortfolioEvent("artwork_view",item.id,locale)}} />;
  return <section className="visual-section section-shell" id="visual">
    <header className="section-heading"><p className="eyebrow">{c.visualEyebrow}</p><h2>{studio?.[locale] ?? (subject==="visual"?pick(locale,"Illustration & print","تصویرسازی و چاپ"):c.visualTitle)}</h2><p>{studio?.scope[locale==="fa"?1:0] ?? (subject==="visual"?pick(locale,"Vector illustrations, posters and print layouts.","تصویرسازی وکتور، پوستر و طرح‌های چاپی."):c.visualIntro)}</p></header>
    {studio ? <div className="studio-stills">{works.map((item,index)=>card(item,index))}</div> : works.length > 0 && <div className="art-layout">{card(works[0],0,true)}<div className="art-side"><div className="art-annotation"><span>✳</span><p className="hand-note">{pick(locale,"Different tools.\nThe same curiosity.","ابزارهای متفاوت؛\nهمان کنجکاوی.")}</p></div>{works.slice(1,3).map((item,index)=>card(item,index+1))}</div></div>}
    {!studio && <div className="art-strip art-strip-more">{works.slice(3).map((item,index)=>card(item,index+3))}</div>}
    {activeIndex >= 0 && <ProjectModal items={gallery} activeIndex={activeIndex} setActiveIndex={(index)=>{const target=works[index];if(target){setActiveArtwork(target.id);trackPortfolioEvent("artwork_view",target.id,locale)}}} onClose={()=>setActiveArtwork(null)} locale={locale} showPhotoArrows/>}
  </section>;
}
export function MotionWork({ locale,subject="all" }: { locale: Locale;subject?:string }) {
  const c = copy[locale];
  const managed = usePortfolioContent();
  const works = managed.motion.filter((item) => item.visible && (subject==="all" || motionSubject(item)===subject));
  const studio=studioServices.find(service=>service.id===subject);
  const [activeClip, setActiveClip] = useState<string | null>(null);
  const activeMotion = works.findIndex(item => item.id === activeClip);
  function openClip(id: string) {
    setActiveClip(id);
    trackPortfolioEvent("video_view",id,locale);
  }
  const gallery: GalleryItem[] = works.map((item) => ({ kind:"video", src:resolvePortfolioUrl(item.videoUrl, process.env.NEXT_PUBLIC_BASE_PATH || ""), poster:resolvePortfolioUrl(item.posterUrl, process.env.NEXT_PUBLIC_BASE_PATH || ""), title:item.title[locale], note:item.note[locale], portrait:item.portrait }));
  return <section className="motion-section" id="motion"><div className="section-shell">
    <header className="section-heading"><p className="eyebrow">{c.motionEyebrow}</p><h2>{studio?.[locale] ?? c.motionTitle}</h2><p>{studio?.scope[locale==="fa"?1:0] ?? c.motionIntro}</p></header>
    <div className="motion-grid">{works.map((item)=><Video key={item.id} file={item.id} poster={resolvePortfolioUrl(item.posterUrl, process.env.NEXT_PUBLIC_BASE_PATH || "")} title={item.title[locale]} note={item.note[locale]} locale={locale} portrait={item.portrait} onOpen={()=>openClip(item.id)}/>)}</div>
    {activeMotion >= 0 && <ProjectModal items={gallery} activeIndex={activeMotion} setActiveIndex={(index)=>{if (works[index]) openClip(works[index].id)}} onClose={()=>setActiveClip(null)} locale={locale}/>}
    <p className="attribution-note">{pick(locale,"Personal learning studies. Featured brands retain their respective trademarks; these are not presented as commissioned campaigns.","تمرین‌های شخصی و آموزشی. نام‌ها و نشان‌های تجاری متعلق به صاحبانشان هستند؛ این آثار به‌عنوان کمپین سفارش‌داده‌شده معرفی نمی‌شوند.")}</p>
  </div></section>;
}

import { z } from "zod";

const bilingual = z.object({ en: z.string().max(5000), fa: z.string().max(5000) });
const url = z.string().max(1000);
export const portfolioConfigSchema = z.object({
  profile: z.object({
    name: bilingual,
    role: bilingual,
    eyebrow: bilingual,
    headline: bilingual,
    headlineAccent: bilingual,
    intro: bilingual,
    availability: bilingual,
    location: bilingual,
    email: z.string().email().max(254),
    resumeUrl: url,
    portraitUrl: url,
  }),
  about: z.object({ title: bilingual, body: bilingual, body2: bilingual }),
  projects: z.array(z.object({
    id: z.string().min(1).max(80), name: z.string().max(120), imageUrl: url,
    desktopImageUrl: url.optional(), mobileImageUrl: url.optional(),
    repoUrl: url, liveUrl: url, assetUrl: url.optional().default(""), summary: bilingual, description: bilingual,
    status: bilingual, role: bilingual, result: bilingual,
    tags: z.array(z.string().max(40)).max(15), featured: z.boolean(), visible: z.boolean(),
  })).max(50),
  artworks: z.array(z.object({
    id: z.string().min(1).max(80), imageUrl: url, title: bilingual, note: bilingual,
    category: z.string().max(80), visible: z.boolean(),
  })).max(100),
  motion: z.array(z.object({
    id: z.string().min(1).max(80), videoUrl: url, posterUrl: url, title: bilingual,
    note: bilingual, category:z.enum(["3d-animation","motion"]).optional(), portrait: z.boolean(), visible: z.boolean(),
  })).max(100),
  settings: z.object({
    openToWork: z.boolean(), githubUrl: url, linkedinUrl: url, instagramUrl: url,
    seoTitle: bilingual, seoDescription: bilingual,
  }),
});

export type PortfolioConfig = z.infer<typeof portfolioConfigSchema>;
export function isPortfolioConfig(value: unknown): value is PortfolioConfig {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<PortfolioConfig>;
  return !!item.profile && !!item.about && !!item.settings &&
    Array.isArray(item.projects) && item.projects.length <= 50 &&
    Array.isArray(item.artworks) && item.artworks.length <= 100 &&
    Array.isArray(item.motion) && item.motion.length <= 100 &&
    typeof item.profile.email === "string" && item.profile.email.length <= 254 &&
    typeof item.settings.openToWork === "boolean";
}
const b = (en: string, fa: string) => ({ en, fa });
const media = (path: string) => `/media/${path}`;
const plainArtworkFiles = new Map([
  ["illustrator-banner-mockup", "scalp-banner-art"],
  ["illustrator-flyer-mockup", "scalp-flyer-art"],
  ["logo-glam-touch", "glam-touch-art"],
]);

export function plainArtworkSource(artwork: PortfolioConfig["artworks"][number]) {
  const original = plainArtworkFiles.get(artwork.id);
  if (original && artwork.imageUrl === media(`${artwork.id}.webp`)) {
    return media(`${original}.webp`);
  }
  return artwork.imageUrl;
}

export function withPlainArtwork(content: PortfolioConfig): PortfolioConfig {
  return {
    ...content,
    artworks: content.artworks.map((artwork) => ({
      ...artwork,
      imageUrl: plainArtworkSource(artwork),
    })),
  };
}

export const defaultPortfolioConfig: PortfolioConfig = {
  profile: {
    name: b("Yasamin Soraghi", "یاسمین سراقی"),
    role: b("Frontend Developer & Visual Creator", "توسعه‌دهنده فرانت‌اند و خالق آثار بصری"),
    eyebrow: b("A DEVELOPER’S MIND. AN ARTIST’S NOTEBOOK.", "ذهن یک توسعه‌دهنده؛ دفتر یک هنرمند"),
    headline: b("Built with logic.", "ساخته‌شده با منطق."),
    headlineAccent: b("Made with feeling.", "شکل‌گرفته با احساس."),
    intro: b("I build bilingual websites, storefronts and booking tools. I also design illustrations and edit short videos.", "سایت دوزبانه، فروشگاه و سامانه نوبت‌دهی می‌سازم. تصویرسازی و تدوین ویدئوهای کوتاه هم انجام می‌دهم."),
    availability: b("Available for freelance projects and frontend roles.", "آماده همکاری در پروژه‌های فریلنسری و موقعیت‌های فرانت‌اند."),
    location: b("Tehran, Iran · Remote friendly", "تهران، ایران · آماده همکاری ریموت"),
    email: "yasaminsoraghi@gmail.com",
    resumeUrl: "/cv/yasamin-soraghi.pdf",
    portraitUrl: media("yasamin-portrait.webp"),
  },
  about: {
    title: b("Curiosity connects the dots.", "کنجکاوی، نقطه‌ها را به هم وصل می‌کند."),
    body: b("I’m Yasamin, a computer engineering student in Tehran. I started with HTML and CSS, then followed the questions into React, Next.js and server-side development.", "من یاسمینم، دانشجوی مهندسی کامپیوتر در تهران. از HTML و CSS شروع کردم و سؤال‌ها را تا React، Next.js و توسعه سمت سرور دنبال کردم."),
    body2: b("I care about accessible interfaces, clear systems and the visual details that make digital work memorable.", "برای رابط‌های دسترس‌پذیر، سیستم‌های روشن و جزئیات بصری‌ای که یک تجربه دیجیتال را ماندگار می‌کنند ارزش قائلم."),
  },
  projects: [
    { id:"dr-soraghi", name:"Dr. Soraghi", imageUrl:media("projects/dr-soraghi.webp"), desktopImageUrl:media("projects/dr-soraghi.webp"), mobileImageUrl:media("projects/dr-soraghi-mobile.webp"), repoUrl:"", liveUrl:"https://drsoraghi.com/", assetUrl:"", summary:b("A bilingual clinic website and appointment flow.","وب‌سایت دوزبانه مطب و مسیر نوبت‌گیری آنلاین"), description:b("Patients can read procedure guides, choose an appointment and arrange a deposit. The mobile layout keeps booking within reach while people browse in Persian or English.","مراجعه‌کننده می‌تواند راهنمای آمادگی را بخواند، زمان ویزیت را انتخاب و بیعانه پرداخت کند. در نسخه موبایل هنگام مطالعه به هر دو زبان، نوبت‌گیری در دسترس است."), status:b("Live","منتشر شده"), role:b("Web development","توسعه وب"), result:b("Guidance and booking in one place","راهنما و نوبت‌گیری در یک مسیر"), tags:["Next.js","Prisma","PostgreSQL"], featured:true, visible:true },
    { id:"reactkala", name:"ReactKala", imageUrl:media("projects/reactkala.webp"), desktopImageUrl:media("projects/reactkala.webp"), mobileImageUrl:media("projects/reactkala-mobile.webp"), repoUrl:"https://github.com/Yasamin-E84/ReactKala", liveUrl:"", assetUrl:"", summary:b("A storefront, built component by component.","یک فروشگاه؛ کامپوننت به کامپوننت."), description:b("Reusable product sections, API-fed carousels, mobile navigation and a map-based address picker, connected with React Context and a local mock API.","بخش‌های محصول قابل‌استفاده مجدد، اسلایدرهای متصل به API، منوی موبایل و انتخاب آدرس روی نقشه با React Context و API آزمایشی محلی."), status:b("In progress · local mock API","در حال توسعه · API آزمایشی محلی"), role:b("Frontend development","توسعه فرانت‌اند"), result:b("Reusable commerce UI system","سیستم رابط فروشگاهی قابل‌استفاده مجدد"), tags:["React","Tailwind","REST API"], featured:true, visible:true },
    { id:"digikala", name:"Digikala / API", imageUrl:media("projects/digikala.webp"), desktopImageUrl:media("projects/digikala.webp"), mobileImageUrl:media("projects/digikala-mobile.webp"), repoUrl:"https://github.com/Yasamin-E84/Digikala-API-Responsive", liveUrl:"https://yasamin-e84.github.io/Digikala-API-Responsive/", assetUrl:"", summary:b("From data to a responsive interface.","از داده تا رابطی واکنش‌گرا."), description:b("A responsive Persian interface with modular JavaScript, fetched JSON and reusable DOM rendering.","رابط فارسی واکنش‌گرا با جاوااسکریپت ماژولار، دریافت JSON و ساخت اجزای DOM."), status:b("Interface study · live demo","تمرین رابط کاربری · دموی آنلاین"), role:b("Frontend development","توسعه فرانت‌اند"), result:b("Responsive data-driven storefront","فروشگاه واکنش‌گرا و داده‌محور"), tags:["JavaScript","Tailwind","JSON"], featured:false, visible:true },
    { id:"golestan", name:"Golestan", imageUrl:media("projects/golestan-desktop.webp"), desktopImageUrl:media("projects/golestan-desktop.webp"), mobileImageUrl:media("projects/golestan-mobile.webp"), repoUrl:"https://github.com/Yasamin-E84/Golestan", liveUrl:"https://yasamin-e84.github.io/Golestan/", assetUrl:"", summary:b("A familiar brand, reconstructed in React.","بازسازی یک برند آشنا با React."), description:b("Reusable components and responsive RTL layouts for a Persian brand-page reconstruction.","کامپوننت‌های قابل‌استفاده مجدد و چیدمان راست‌به‌چپ واکنش‌گرا برای بازسازی صفحه یک برند ایرانی."), status:b("Educational interface study","تمرین آموزشی رابط کاربری"), role:b("Frontend development","توسعه فرانت‌اند"), result:b("Reusable RTL component system","سیستم کامپوننت راست‌به‌چپ"), tags:["React","Tailwind","RTL"], featured:false, visible:true },
    { id:"dastresi", name:"Dastresi / Next.js", imageUrl:media("projects/dastresi-desktop.webp"), desktopImageUrl:media("projects/dastresi-desktop.webp"), mobileImageUrl:media("projects/dastresi-mobile.webp"), repoUrl:"https://github.com/Yasamin-E84/Dastresi-NextJS", liveUrl:"https://yasamin-e84.github.io/Dastresi-NextJS/", assetUrl:"", summary:b("A full storefront rebuilt from structured data.","بازسازی یک فروشگاه کامل با داده‌های ساختاریافته."), description:b("A responsive RTL commerce interface whose reusable Next.js sections read the hero, navigation, deals, products, brands and editorial content from a local JSON data source at build time.","رابط فروشگاهی راست‌به‌چپ و واکنش‌گرا با بخش‌های قابل‌استفاده مجدد در Next.js که بنرها، ناوبری، پیشنهادها، محصولات، برندها و محتوای مجله را هنگام ساخت از داده‌های JSON می‌خواند."), status:b("Educational interface study · live demo","تمرین آموزشی رابط کاربری · دموی آنلاین"), role:b("Frontend architecture and responsive UI","معماری فرانت‌اند و رابط واکنش‌گرا"), result:b("Data-driven static storefront for GitHub Pages","فروشگاه استاتیک داده‌محور برای GitHub Pages"), tags:["Next.js","React","Tailwind CSS","JSON","RTL"], featured:false, visible:true },
  ],
  artworks: [
    ["ys-orbit","YS · Orbit","YS · مدار","3D · identity study","اتود هویت بصری سه‌بعدی","3D"],
    ["ys-medallion","YS · Medallion","YS · مدال","3D · identity study","اتود هویت بصری سه‌بعدی","3D"],
    ["ys-orrery","YS · Orrery","YS · منظومه","3D · identity study","اتود هویت بصری سه‌بعدی","3D"],
    ["brew-studio","Brew Hub · Studio","Brew Hub · استودیو","3D · identity study","اتود هویت بصری سه‌بعدی","3D"],
    ["illustrator-final","A world of my own","جهانی از آنِ من","Illustrator · final course project","ایلاستریتور · پروژه نهایی دوره","Illustrator"],
    ["vector-fox","In good company","همراهی کوچک","Illustrator · vector study","ایلاستریتور · تمرین وکتور","Illustrator"],
    ["vector-dragon","A little imagination","کمی خیال","Illustrator · character study","ایلاستریتور · تمرین شخصیت","Illustrator"],
    ["vector-mandala","Finding a rhythm","پیدا کردن ریتم","Illustrator · pattern study","ایلاستریتور · تمرین الگو","Illustrator"],
    ["illustrator-blend","World Graphics Day","روز جهانی گرافیک","Illustrator · Persian poster","ایلاستریتور · پوستر فارسی","Illustrator"],
    ["illustrator-knife","Ink and edge","جوهر و لبه","Illustrator · emblem study","ایلاستریتور · تمرین نشان","Illustrator"],
    ["illustrator-rocket","Launch study","تمرین پرتاب","Illustrator · ink illustration","ایلاستریتور · تصویرسازی جوهری","Illustrator"],
    ["illustrator-banner-mockup","Scalp Yasamin · standing banner","اسکالپ یاسمین · بنر ایستاده","Illustrator · print design","ایلاستریتور · طراحی چاپی","Illustrator"],
    ["illustrator-flyer-mockup","Scalp Yasamin · two-sided flyer","اسکالپ یاسمین · فلایر دورو","Illustrator · print design","ایلاستریتور · طراحی چاپی","Illustrator"],
    ["logo-glam-touch","Glam Touch","Glam Touch","Illustrator · logo design","ایلاستریتور · طراحی لوگو","Branding"],
    ["scalp-yasamin-logo","Scalp Yasamin · logo","اسکالپ یاسمین · لوگو","Illustrator · brand identity","ایلاستریتور · هویت بصری","Branding"],
    ["vector-panda","Panda character","شخصیت پاندا","Illustrator · vector character","ایلاستریتور · شخصیت وکتور","Illustrator"],
  ].map(([id,en,fa,nEn,nFa,category]) => ({ id, imageUrl:media(`${plainArtworkFiles.get(id) ?? id}.webp`), title:b(en,fa), note:b(nEn,nFa), category, visible:true })),
  motion: [
    ["ys-orrery","YS · Orrery","YS · منظومه","3D logo animation","انیمیشن سه‌بعدی نشان",false],
    ["ys-transit","YS · Transit","YS · گذر","3D logo animation","انیمیشن سه‌بعدی نشان",false],
    ["brew-1","Brew Hub · Olive Relief","Brew Hub · Olive Relief","Brand motion concept","اتود موشن برند",false],
    ["brew-2","Brew Hub · Brass Orbit","Brew Hub · Brass Orbit","Brand motion concept","اتود موشن برند",false],
    ["social-network","Social Network","Social Network","After Effects · 8 sec · motion study","افتر افکتس · ۸ ثانیه · تمرین موشن",false],
    ["digikala","Digikala","Digikala","After Effects · promotional motion","افتر افکتس · موشن تبلیغاتی",false],
    ["bank-mellat","Bank Mellat","بانک ملت","After Effects · logo motion","افتر افکتس · لوگوموشن",true],
    ["pepsi","Pepsi","Pepsi","After Effects · brand animation","افتر افکتس · انیمیشن برند",true],
    ["sam-freeze","Sam Freeze","Sam Freeze","After Effects · freeze-frame study","افتر افکتس · تمرین فریز فریم",false],
    ["walkman","Walkman","Walkman","After Effects · product animation","افتر افکتس · انیمیشن محصول",true],
    ["snapp-food","Snapp Food","Snapp Food","After Effects · brand study","افتر افکتس · تمرین برند",false],
    ["watch","Watch","Watch","After Effects · product animation","افتر افکتس · انیمیشن محصول",false],
    ["milky-way","Milky Way","Milky Way","After Effects · visual experiment","افتر افکتس · تجربه بصری",false],
    ["brew-3","Brew Hub · House Seal","Brew Hub · House Seal","Brand motion concept","اتود موشن برند",false],
    ["brew-4","Brew Hub · First Pour","Brew Hub · First Pour","Brand motion concept","اتود موشن برند",false],
    ["brew-5","Brew Hub · Bean Bloom","Brew Hub · Bean Bloom","Brand motion concept","اتود موشن برند",false],
    ["brew-reel-1","Brew Hub · Coffee Garden","Brew Hub · Coffee Garden","Vertical motion concept","طرح موشن عمودی",true],
    ["brew-reel-2","Brew Hub · Roast Eclipse","Brew Hub · Roast Eclipse","Vertical motion concept","طرح موشن عمودی",true],
    ["brew-reel-3","Brew Hub · Crema","Brew Hub · Crema","Vertical motion concept","طرح موشن عمودی",true],
    ["brew-reel-4","Brew Hub · First Pour","Brew Hub · First Pour","Vertical motion concept","طرح موشن عمودی",true],
    ["brew-reel-5","Brew Hub · Bean Bloom","Brew Hub · Bean Bloom","Vertical motion concept","طرح موشن عمودی",true],
  ].map(([id,en,fa,nEn,nFa,portrait]) => ({ id:id as string, videoUrl:media(`video/${id}.mp4`), posterUrl:media(`video/${id}.webp`), title:b(en as string,fa as string), note:b(nEn as string,nFa as string), portrait:portrait as boolean, visible:true })),
  settings: {
    openToWork:true,
    githubUrl:"https://github.com/Yasamin-E84",
    linkedinUrl:"",
    instagramUrl:"",
    seoTitle:b("Yasamin Soraghi — Frontend Developer & Visual Creator","یاسمین سراقی — توسعه‌دهنده فرانت‌اند و خالق آثار بصری"),
    seoDescription:b("React and Next.js projects, visual design, motion and video editing by Yasamin Soraghi.","پروژه‌های React و Next.js، طراحی بصری، موشن و تدوین یاسمین سراقی."),
  },
};

export function resolvePortfolioUrl(value: string, basePath = "") {
  if (!value || /^(https?:|data:|blob:)/.test(value)) return value;
  const normalized = value.startsWith("/") ? value : `/${value}`;
  const revision = /^\/media\/.+\.(webp|mp4)$/.test(normalized) && !normalized.includes("portrait") ? "?preview=orbit-2" : "";
  return `${basePath}${normalized}${revision}`;
}

export const artworkCollectionVersion = "3";

export function addMissingArtworkEditions(content: PortfolioConfig): PortfolioConfig {
  const newIds = new Set([
    "illustrator-banner-mockup", "illustrator-flyer-mockup", "scalp-yasamin-logo",
    "vector-panda","ys-orbit","ys-medallion","ys-orrery","brew-studio",
  ]);
  const existing = new Set(content.artworks.map(({ id }) => id));
  const additions = defaultPortfolioConfig.artworks.filter(({ id }) => newIds.has(id) && !existing.has(id));
  return { ...content, artworks: [...additions,...content.artworks] };
}

export function addStudioClips(content:PortfolioConfig){
  const existing=new Set(content.motion.map(item=>item.id));
  const clips=defaultPortfolioConfig.motion.filter(({id})=>/^(ys-|brew-)/.test(id)&&!existing.has(id));
  return {...content,motion:[...clips,...content.motion]};
}

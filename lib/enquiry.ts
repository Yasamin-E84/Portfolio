import { studioServices } from "./studio";
import type { Locale } from "./content";
export const contactDraft = (locale: Locale) =>
  locale === "fa"
    ? "سلام یاسمین، نمونه‌کارهایت را در سایت دیدم. می‌خواهم درباره هزینه و زمان انجام این پروژه صحبت کنیم.\n\nشرح پروژه‌ام: "
    : "Hi Yasamin, I found your work through your portfolio. Could we discuss the scope, timing and cost of this project?\n\nMy project: ";
export const emailDraft = (
  locale: Locale,
  address = "yasaminsoraghi@gmail.com",
) =>
  "mailto:" +
  address +
  "?subject=" +
  encodeURIComponent(
    locale === "fa"
      ? "درخواست همکاری از سایت یاسمین"
      : "Project enquiry from your portfolio",
  ) +
  "&body=" +
  encodeURIComponent(contactDraft(locale));

export const services = [
  {
    id: "landing",
    en: "Landing page",
    fa: "لندینگ پیج",
    scope: [
      "One responsive page, up to six sections and a contact form.",
      "یک صفحه واکنش‌گرا، تا شش بخش و فرم تماس.",
    ],
    usd: 280,
    irr: 110_000_000,
    days: 5,
  },
  {
    id: "business",
    en: "Business website",
    fa: "سایت شرکتی",
    scope: [
      "Up to five pages, enquiry form and a simple content editor.",
      "تا پنج صفحه، فرم درخواست و پنل ساده مدیریت محتوا.",
    ],
    usd: 740,
    irr: 290_000_000,
    days: 12,
  },
  {
    id: "store",
    en: "Storefront",
    fa: "رابط فروشگاه",
    scope: [
      "Catalogue, product page and cart using an existing API. Checkout quoted separately.",
      "فهرست، صفحه محصول و سبد خرید متصل به API موجود. پرداخت جداگانه برآورد می‌شود.",
    ],
    usd: 1050,
    irr: 420_000_000,
    days: 18,
  },
  {
    id: "dashboard",
    en: "Web app or dashboard",
    fa: "وب‌اپ یا داشبورد",
    scope: [
      "One user role, up to four screens and one existing data source.",
      "یک نقش کاربری، تا چهار صفحه و اتصال به یک منبع داده موجود.",
    ],
    usd: 900,
    irr: 360_000_000,
    days: 15,
  },
  ...studioServices,
  {
    id: "illustration",
    en: "Illustration or print",
    fa: "تصویرسازی یا چاپ",
    scope: [
      "One vector illustration or one-sided flyer, with a print-ready PDF.",
      "یک تصویر وکتور یا فلایر یک‌رو، همراه فایل آماده چاپ.",
    ],
    usd: 95,
    irr: 33_000_000,
    days: 3,
  },
  {
    id: "motion",
    en: "Motion graphics",
    fa: "موشن گرافیک",
    scope: [
      "A 10–15 second animation using your logo or artwork, in one format.",
      "انیمیشن ۱۰ تا ۱۵ ثانیه‌ای با لوگو یا طرح شما در یک اندازه.",
    ],
    usd: 165,
    irr: 58_000_000,
    days: 5,
  },
  {
    id: "edit",
    en: "Short video edit",
    fa: "تدوین ویدئو",
    scope: [
      "Up to 60 seconds from 10 minutes of supplied footage, including titles.",
      "تا ۶۰ ثانیه خروجی از ۱۰ دقیقه فیلم شما، همراه با نوشته‌ها.",
    ],
    usd: 75,
    irr: 26_000_000,
    days: 3,
  },
];
// Stable flags preserve legacy 0/1 orders.
export const options = [
  {
    bit: 1,
    en: "Second language",
    fa: "زبان دوم",
    detail: [
      "Supply the translation. I’ll adapt the layout and direction.",
      "ترجمه را شما می‌دهید و چیدمان و جهت متن را تنظیم می‌کنم.",
    ],
    percent: 25,
    web: false,
  },
  {
    bit: 2,
    en: "Extra revision",
    fa: "یک دور اصلاح اضافه",
    detail: [
      "A second round of feedback within the agreed scope.",
      "دور دوم بازخورد و اصلاح در محدوده توافق.",
    ],
    percent: 10,
    web: false,
  },
  {
    bit: 4,
    en: "Handover session",
    fa: "جلسه آموزش",
    detail: [
      "A 45-minute walkthrough and a written checklist.",
      "۴۵ دقیقه آموزش همراه با چک‌لیست مکتوب.",
    ],
    usd: 40,
    irr: 15_000_000,
    web: false,
  },
  {
    bit: 8,
    en: "Launch support",
    fa: "پشتیبانی انتشار",
    detail: [
      "Domain setup and up to two hours of updates in the first month. Hosting billed separately.",
      "اتصال دامنه و تا دو ساعت به‌روزرسانی در ماه اول. هزینه هاست جداست.",
    ],
    usd: 95,
    irr: 35_000_000,
    web: true,
  },
] as const;
export function optionsFor(id: string) {
  return options.filter(
    (o) => !o.web || ["landing", "business", "store", "dashboard"].includes(id),
  );
}
export function optionCost(
  o: (typeof options)[number],
  amount: number,
  locale: Locale,
) {
  return "percent" in o
    ? Math.ceil((amount * o.percent) / 100)
    : locale === "fa"
      ? o.irr
      : o.usd;
}
export function estimate(id: string, locale: Locale, extra: boolean | number) {
  const service = services.find((s) => s.id === id);
  if (!service) throw Error("Unknown service");
  const price = locale === "fa" ? service.irr : service.usd;
  const flags = Number(extra);
  const selected = optionsFor(id).filter((o) => flags & o.bit);
  const base =
    price + selected.reduce((sum, o) => sum + optionCost(o, price, locale), 0);
  const days =
    Math.ceil(service.days * (flags & 1 ? 1.25 : 1)) +
    selected.filter((o) => o.bit !== 1).length;
  return {
    base,
    high: Math.round(base * 1.35),
    days,
    maxDays: Math.ceil(days * 1.4),
  };
}
export function money(n: number, locale: Locale) {
  return locale === "fa"
    ? n.toLocaleString("fa-IR") + " ریال"
    : "$" + n.toLocaleString("en-US");
}
export const stages = [
  "request",
  "quote",
  "building",
  "review",
  "delivered",
  "closed",
] as const;
export const stageLabels = {
  en: [
    "Request received",
    "Quote ready",
    "In progress",
    "Your review",
    "Delivered",
    "Closed",
  ],
  fa: [
    "درخواست ثبت شد",
    "پیشنهاد آماده است",
    "در حال اجرا",
    "بررسی شما",
    "تحویل شد",
    "بسته شد",
  ],
};
export type OrderView = {
  scope?:string|null;
  id: string;
  locale: Locale;
  service: string;
  extra: number;
  stage: (typeof stages)[number];
  payment: "none" | "due" | "checking" | "paid" | "retry";
  destination: string;
  usdtCents?: number;
  txHash?: string;
  wallet?: string;
  amount: number;
  discount: number;
  note: string;
  created: number;
  updated: number;
  referral: string;
  version: number;
};
export type AdminOrder = OrderView & {
  lastAuthor?: 'client'|'admin'|null;
  name: string;
  email: string;
  brief: string;
  invited: string;
};
export const net = (amount: number, discount: number) =>
  Math.round((amount * (100 - discount)) / 100);

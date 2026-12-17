import { studioServices } from "./studio";
import type { Locale } from "./content";
import { optionCost, options } from "./enquiry";

export type Scope = Record<string, number>;
export const scopeGroups = [
  {
    id: "student",
    en: "Pages, prototypes & testing",
    fa: "صفحه، نمونه اولیه و تست",
  },
  { id: "web", en: "Website features", fa: "امکانات سایت" },
  { id: "app", en: "Store & dashboard", fa: "فروشگاه و داشبورد" },
  { id:"studio",en:"Logo & 3D",fa:"لوگو و سه‌بعدی" },
  { id: "art", en: "Illustration & print", fa: "تصویرسازی و چاپ" },
  { id: "video", en: "Motion & editing", fa: "موشن و تدوین" },
] as const;

function item(
  id: string,
  group: (typeof scopeGroups)[number]["id"],
  en: string,
  fa: string,
  usd: number,
  irr: number,
  days: number,
  max = 1,
) {
  return { id, group, en, fa, usd, irr, days, max };
}
export type ScopeItem = ReturnType<typeof item>;

export const scopeItems = [
  item("repair-form","student","Fix one contact form and verify delivery","رفع یک ایراد فرم و تست دریافت پیام",58,21_000_000,2),
  item(
    "responsive",
    "student",
    "One HTML/CSS page with mobile navigation (3 sections)",
    "یک صفحه HTML و CSS با منوی موبایل (۳ بخش)",
    42,
    15_000_000,
    2,
  ),
  item(
    "widget",
    "student",
    "One interactive price or booking calculator",
    "محاسبه‌گر قیمت یا رزرو",
    28,
    10_000_000,
    1,
    4,
  ),
  item(
    "list",
    "student",
    "A searchable React list with one filter",
    "فهرست React با جست‌وجو و یک فیلتر",
    36,
    13_000_000,
    1.5,
  ),
  item(
    "records",
    "student",
    "Create, edit and delete records in one existing API",
    "افزودن، ویرایش و حذف رکوردها در یک API موجود",
    48,
    17_000_000,
    2,
  ),
  item(
    "qa",
    "student",
    "Test one flow on mobile and desktop, with a written bug report",
    "تست یک مسیر در موبایل و دسکتاپ همراه گزارش خطا",
    18,
    6_000_000,
    1,
  ),
  item(
    "react-home",
    "student",
    "Recreate a React homepage from a reference (up to 3 sections)",
    "بازسازی صفحه اصلی در React از روی نمونه (تا ۳ بخش)",
    65,
    24_000_000,
    2,
  ),
  item(
    "json",
    "student",
    "Load sample data from db.json",
    "خواندن داده‌های نمونه از db.json",
    18,
    6_000_000,
    1,
  ),
  item(
    "section",
    "web",
    "One responsive page section",
    "یک بخش واکنش‌گرا از صفحه",
    35,
    14_000_000,
    0.5,
    10,
  ),
  item(
    "contact",
    "web",
    "Contact form with validation",
    "فرم تماس با اعتبارسنجی",
    70,
    26_000_000,
    2,
  ),
  item(
    "page",
    "web",
    "Additional page in the same layout",
    "صفحه اضافه با همان قالب",
    80,
    32_000_000,
    1,
    10,
  ),
  item(
    "editor",
    "web",
    "Simple content editor",
    "پنل ساده ویرایش محتوا",
    140,
    52_000_000,
    3,
  ),
  item(
    "catalogue",
    "app",
    "Product catalogue with filters",
    "فهرست محصولات با فیلتر",
    360,
    144_000_000,
    6,
  ),
  item(
    "product",
    "app",
    "Product detail template",
    "قالب صفحه محصول",
    190,
    76_000_000,
    4,
  ),
  item(
    "cart",
    "app",
    "Shopping cart without checkout",
    "سبد خرید بدون پرداخت",
    260,
    104_000_000,
    5,
  ),
  item(
    "screen",
    "app",
    "Dashboard screen for one user role",
    "صفحه داشبورد برای یک نقش کاربری",
    165,
    66_000_000,
    3,
    10,
  ),
  item(
    "api",
    "app",
    "Connect one existing API",
    "اتصال به یک API موجود",
    240,
    96_000_000,
    3,
    10,
  ),
  ...studioServices.map(s => item(s.id,"studio",s.en+" — "+s.scope[0],s.fa+" — "+s.scope[1],s.usd,s.irr,s.days,s.id==="logo"?1:10)),
  item(
    "artwork",
    "art",
    "Vector illustration or single-sided flyer",
    "تصویرسازی وکتور یا فلایر یک‌رو",
    75,
    26_000_000,
    2,
    10,
  ),
  item(
    "print",
    "art",
    "Prepare one print-ready PDF",
    "آماده‌سازی یک PDF برای چاپ",
    20,
    7_000_000,
    1,
    10,
  ),
  item(
    "animation",
    "video",
    "Animate supplied artwork (up to 10 seconds)",
    "متحرک‌سازی طرح آماده (تا ۱۰ ثانیه)",
    110,
    39_000_000,
    3,
    10,
  ),
  item(
    "extension",
    "video",
    "5 more seconds of animation",
    "۵ ثانیه موشن اضافه",
    55,
    19_000_000,
    2,
    10,
  ),
  item(
    "cut",
    "video",
    "60-second edit from up to 10 minutes of footage",
    "تدوین ۶۰ ثانیه از حداکثر ۱۰ دقیقه فیلم",
    60,
    21_000_000,
    2,
    10,
  ),
  item(
    "titles",
    "video",
    "Titles for one short video",
    "عنوان‌گذاری یک ویدئوی کوتاه",
    15,
    5_000_000,
    1,
    10,
  ),
];

const presets: Record<string, Scope> = {
  custom: {},
  repair: { "repair-form": 1 },
  pageDemo: { responsive: 1 },
  interactive: { widget: 1 },
  directory: { list: 1, json: 1 },
  check: { qa: 1 },
  student: { "react-home": 1, json: 1 },
  landing: { section: 6, contact: 1 },
  business: { section: 6, contact: 1, page: 4, editor: 1 },
  store: { catalogue: 1, product: 1, cart: 1, api: 1 },
  dashboard: { screen: 4, api: 1 },
  ...Object.fromEntries(studioServices.map(({id}) => [id,{[id]:1}])),
  illustration: { artwork: 1, print: 1 },
  motion: { animation: 1, extension: 1 },
  edit: { cut: 1, titles: 1 },
};

export function presetScope(service: string): Scope {
  if (!Object.hasOwn(presets, service)) throw Error("Unknown scope");
  return { ...presets[service] };
}

const itemById = new Map(scopeItems.map((entry) => [entry.id, entry]));
export function validScope(input: unknown): input is Scope {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const prototype = Object.getPrototypeOf(input);
  if (prototype !== Object.prototype && prototype !== null) return false;
  return Object.entries(input).every(([id, qty]) => {
    const entry = itemById.get(id);
    return !!entry && Number.isInteger(qty) && qty >= 0 && qty <= entry.max;
  });
}

function isWeb(entry: ScopeItem) {
  return (
    entry.group === "web" ||
    entry.group === "app" ||
    ["repair-form", "react-home", "responsive", "list", "widget"].includes(entry.id)
  );
}

export function scopeOptions(scope: Scope) {
  const selected = scopeItems.filter((entry) => scope[entry.id] > 0);
  if (!selected.length) return [];
  const web = selected.some(isWeb);
  return options.filter((option) => !option.web || web);
}

export function scopeEstimate(scope: Scope, locale: Locale, extra = 0) {
  if (!validScope(scope)) throw Error("Invalid scope");
  const lines = scopeItems
    .filter((entry) => scope[entry.id] > 0)
    .map((item) => {
      const qty = scope[item.id];
      return {
        item,
        qty,
        amount: qty * (locale === "fa" ? item.irr : item.usd),
      };
    });
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const selected = scopeOptions(scope).filter((option) => option.bit & extra);
  const base =
    subtotal +
    selected.reduce(
      (sum, option) => sum + optionCost(option, subtotal, locale),
      0,
    );
  const effort = lines.reduce(
    (sum, line) => sum + line.qty * line.item.days,
    0,
  );
  const days =
    Math.ceil(effort * (extra & 1 ? 1.25 : 1)) +
    selected.filter((option) => option.bit !== 1).length;
  return {
    base,
    high: Math.round(base * 1.35),
    days,
    maxDays: Math.ceil(days * 1.4),
    subtotal,
    web: lines.some((line) => isWeb(line.item)),
    lines,
  };
}

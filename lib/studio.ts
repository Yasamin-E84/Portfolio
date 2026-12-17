// Keep the quote, feature list, portfolio filters and service metadata in sync.
export const studioServices = [
  {
    id: "logo" as const,
    en: "Logo design",
    fa: "طراحی لوگو",
    scope: [
      "One original logo concept, refined and delivered in SVG and transparent PNG.",
      "یک طرح اختصاصی لوگو با اصلاح نهایی و تحویل SVG و PNG شفاف.",
    ],
    usd: 120,
    irr: 42_000_000,
    days: 4,
  },
  {
    id: "3d-render" as const,
    en: "3D render",
    fa: "رندر سه‌بعدی",
    scope: [
      "One high-resolution still of your logo or supplied model, with materials and studio lighting.",
      "یک تصویر با وضوح بالا از لوگو یا مدل آماده شما، با متریال و نورپردازی استودیویی.",
    ],
    usd: 95,
    irr: 34_000_000,
    days: 3,
  },
  {
    id: "3d-animation" as const,
    en: "3D animation",
    fa: "انیمیشن سه‌بعدی",
    scope: [
      "A 5–8 second reveal of your logo or supplied model, in one HD format.",
      "نمایش سه‌بعدی لوگو یا مدل آماده شما در یک ویدئوی ۵ تا ۸ ثانیه‌ای با کیفیت HD.",
    ],
    usd: 225,
    irr: 80_000_000,
    days: 6,
  },
];

export function artworkSubject(category: string) {
  if (/^(logo( design)?|branding|طراحی لوگو|لوگو)$/i.test(category.trim()))
    return "logo";
  if (/^(3d([ -]renders?)?|رندر سه‌بعدی)$/i.test(category.trim()))
    return "3d-render";
  return "visual";
}

// Legacy entries predate the CMS category field. Only the rendered films
// are grouped here. The flat motion studies keep their original subject.
export function motionSubject(item: { id: string; category?: string }) {
  return (
    item.category ??
    (/^(ys-(orrery|transit)|brew-(reel-)?[123])$/.test(item.id)
      ? "3d-animation"
      : "motion")
  );
}

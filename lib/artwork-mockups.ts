import { pick, publicPath, type Locale } from "./content";
import type { PortfolioConfig } from "./portfolio-config";

type MockupLayout = "print" | "studio" | "landscape" | "banner" | "flyer" | "logo" | "scalp";
type Bilingual = readonly [en: string, fa: string];
type Artwork = PortfolioConfig["artworks"][number];

const labels: Record<MockupLayout, readonly Bilingual[]> = {
  print: [
    ["Overhead print", "چاپ از نمای بالا"],
    ["Walnut wall frame", "قاب چوب گردو روی دیوار"],
    ["Studio clipboard", "تخته‌گیرهٔ کارگاه"],
  ],
  studio: [
    ["Print on concrete", "چاپ روی سطح بتنی"],
    ["Framed by the window", "قاب کنار پنجره"],
    ["Pinned studio print", "چاپ نصب‌شده روی دیوار کارگاه"],
  ],
  landscape: [
    ["Overhead print", "چاپ از نمای بالا"],
    ["Oak wall frame", "قاب چوب بلوط روی دیوار"],
    ["Print resting on a ledge", "چاپ تکیه‌داده به لبهٔ دیوار"],
  ],
  banner: [
    ["Roll-up stand", "استند رول‌آپ"],
    ["Reception display", "استند فضای پذیرش"],
    ["Wall hanging", "بنر آویز دیواری"],
  ],
  flyer: [
    ["Front and back on a tabletop", "پشت و رو روی میز"],
    ["Front and back against limestone", "پشت و رو کنار سنگ آهک"],
    ["Print stacks", "دسته‌های فلایر"],
  ],
  logo: [
    ["Stationery", "ست اداری"],
    ["Framed brand print", "چاپ قاب‌شدهٔ نشان"],
    ["Studio clipboard", "تخته‌گیرهٔ کارگاه"],
  ],
  scalp: [
    ["Textured business card", "کارت ویزیت بافت‌دار"],
    ["Amber bottle label", "برچسب بطری شیشه‌ای کهربایی"],
    ["Frosted glass decal", "نشان روی شیشهٔ مات"],
  ],
};

const editions: Record<string, { layout: MockupLayout; original?: string }> = {
  "illustrator-final": { layout: "print" },
  "vector-fox": { layout: "landscape" },
  "photoshop-cloud": { layout: "landscape" },
  "vector-dragon": { layout: "print" },
  "photoshop-type-portrait": { layout: "studio" },
  "vector-mandala": { layout: "print" },
  "photoshop-rwby-war": { layout: "studio" },
  "photoshop-retouch": { layout: "studio" },
  "photoshop-dance": { layout: "studio" },
  "illustrator-blend": { layout: "studio" },
  "illustrator-knife": { layout: "print" },
  "illustrator-rocket": { layout: "print" },
  "photoshop-rwby-type": { layout: "studio" },
  "vector-panda": { layout: "print" },
  "logo-glam-touch": { layout: "logo", original: "glam-touch-art" },
  "scalp-yasamin-logo": { layout: "scalp" },
  "illustrator-banner-mockup": { layout: "banner", original: "scalp-banner-art" },
  "illustrator-flyer-mockup": { layout: "flyer", original: "scalp-flyer-art" },
};

export function artworkMockups(artwork: Artwork, locale: Locale) {
  if (artwork.imageUrl !== `/media/${artwork.id}.webp`) return;
  if (!Object.hasOwn(editions, artwork.id)) return;
  const { layout, original = artwork.id } = editions[artwork.id];
  return {
    original: publicPath(`/media/${original}.webp`),
    views: labels[layout].map(([en, fa], index) => ({
      src: publicPath(`/media/mockups/editorial/${artwork.id}-${index + 1}.webp`),
      label: pick(locale, en, fa),
    })),
  };
}

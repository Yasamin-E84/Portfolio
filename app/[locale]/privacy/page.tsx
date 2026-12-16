import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, copy, pick } from "@/lib/content";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return {
    title: locale === "fa" ? "حریم خصوصی" : "Privacy",
    description:
      locale === "fa"
        ? "نحوه استفاده از پیام‌های تماس، ترجیحات مرورگر و آمار بازدید در وب‌سایت یاسمین سراقی."
        : "How Yasamin Soraghi’s portfolio handles contact messages, browser preferences and optional page-view analytics.",
    alternates: {
      canonical: `/${locale}/privacy`,
      languages: { en: "/en/privacy", fa: "/fa/privacy" },
    },
  };
}
export default async function Privacy({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const c = copy[locale];
  return (
    <>
      <Header locale={locale} />
      <main id="main" className="legal-main">
        <Link className="text-link" href={`/${locale}`}>
          ← {c.back}
        </Link>
        <h1>{c.privacy}</h1>
        <p className="legal-date">
          {pick(locale, "Updated 13 December 2026", "به‌روزرسانی: ۲۲ آذر ۱۴۰۵")}
        </p>
        <p>
          {pick(
            locale,
            "This is the personal portfolio of Yasamin Soraghi, based in Tehran, Iran. For privacy questions or a request to remove a message, email yasaminsoraghi@gmail.com.",
            "این وب‌سایت پورتفولیوی شخصی یاسمین سراقی در تهران، ایران است. برای پرسش درباره حریم خصوصی یا درخواست حذف پیام، به yasaminsoraghi@gmail.com ایمیل بزنید.",
          )}
        </p>
        <h2>
          {pick(
            locale,
            "Messages you choose to send",
            "پیام‌هایی که ارسال می‌کنید",
          )}
        </h2>
        <p>
          {pick(
            locale,
            "The contact form collects your name, email address, message and selected language so Yasamin can read and respond to your enquiry. Messages are stored in a private database and are not displayed publicly. If email notifications are enabled, a copy is sent to Yasamin’s Gmail through Google Apps Script; Google then processes that copy, which may remain in the inbox after the database copy is deleted. If email delivery is unavailable or not configured, the private database copy remains available in the admin inbox. Please do not send sensitive personal, medical or financial information.",
            "فرم تماس نام، ایمیل، متن پیام و زبان انتخابی شما را برای مطالعه و پاسخ یاسمین دریافت می‌کند. پیام‌ها در پایگاه داده خصوصی ذخیره می‌شوند و نمایش عمومی ندارند. اگر اعلان‌های ایمیلی فعال باشند، نسخه‌ای از پیام از طریق Google Apps Script به جیمیل یاسمین فرستاده می‌شود؛ گوگل این نسخه را پردازش می‌کند و ممکن است پس از حذف نسخه پایگاه داده، در صندوق ایمیل باقی بماند. اگر ارسال ایمیل در دسترس یا پیکربندی نشده باشد، نسخه خصوصی پیام در صندوق ورودی پنل مدیریت می‌ماند. لطفاً اطلاعات حساس شخصی، پزشکی یا مالی ارسال نکنید.",
          )}
        </p>
        <p>
          {pick(
            locale,
            "Messages older than 90 days are removed from the private database when the next message is saved. If email notifications are enabled, Gmail keeps its copies under Google’s retention and deletion settings. If the site receives no new messages, older database records may remain until cleanup or a requested deletion.",
            "پیام‌های قدیمی‌تر از ۹۰ روز هنگام ذخیره پیام بعدی از پایگاه داده خصوصی حذف می‌شوند. اگر اعلان ایمیلی فعال باشد، نسخه‌های جیمیل تابع تنظیمات نگهداری و حذف گوگل هستند. اگر پیام جدیدی نرسد، رکوردهای قدیمی پایگاه داده ممکن است تا زمان پاک‌سازی یا درخواست حذف باقی بمانند.",
          )}
        </p>
        <h2>{pick(locale,"Project requests and payments","درخواست پروژه و پرداخت")}</h2>
        <p>{pick(locale,"Your name, email, brief, chosen features, optional budget, chat messages, referral, quote and progress are stored privately for project follow-up. Google sends email notices for replies, quotes and updates. Project details and access codes stay out of these emails. Save your private code securely. Anyone with it can view the status, scope and payment instructions, and read and send messages. Keep banking details and passwords out of chat. Order alerts go to my private inbox. Only I can review uploaded receipts. Mask unrelated banking information before uploading. Receipt images are removed when I accept or reject them. I keep the order record for follow-up until you request removal. Yekpay processes PayLink payments. For optional USDT payments, your transaction hash is stored with the order for verification. Blockchain transfers are public. I can issue a replacement access code after verification, only to the original order email.","نام، ایمیل، شرح درخواست، امکانات، بودجه اختیاری، پیام‌های گفت‌وگو، معرفی، قیمت و پیشرفت برای پیگیری به صورت خصوصی ذخیره می‌شوند. اعلان پاسخ، قیمت و تغییرات پروژه از طریق ایمیل گوگل ارسال می‌شود. جزئیات و کد خصوصی در ایمیل نمی‌آیند. کد خصوصی را امن نگه دارید. هر کس آن را داشته باشد می‌تواند وضعیت ، جزئیات و راهنمای پرداخت را ببیند و پیام بخواند و بفرستد. رمز و اطلاعات بانکی را در گفت‌وگو ننویسید. اعلان سفارش به صندوق خصوصی من می‌رود. فقط من رسید را می‌بینم. اطلاعات بانکی غیرضروری را بپوشانید. تصویر رسید پس از تأیید یا رد پاک می‌شود. سوابق سفارش تا درخواست حذف برای پیگیری نگهداری می‌شود. پرداخت با لینک در سایت یک‌پی انجام می‌شود. برای پرداخت اختیاری تتر، هش تراکنش جهت بررسی همراه سفارش ذخیره می‌شود. تراکنش بلاک‌چین عمومی است. پس از احراز هویت کد جایگزین فقط به ایمیل ثبت سفارش ارسال می‌شود.")}</p>
        <h2>
          {pick(
            locale,
            "Essential preferences and abuse prevention",
            "ترجیحات ضروری و پیشگیری از سوءاستفاده",
          )}
        </h2>
        <p>
          {pick(
            locale,
            "Your browser stores your theme, language and analytics choice locally. A first-party language cookie remembers the selected language for up to one year; session storage avoids repeating the solar intro in the same tab. The contact endpoint temporarily stores a salted hash of your network address to limit repeated submissions. Raw IP addresses are not saved in the contact database. Rate-limit records expire after 15 minutes and are removed during the next contact attempt.",
            "مرورگر شما تم، زبان و انتخاب آمارگیری را به‌صورت محلی نگه می‌دارد. یک کوکی خود سایت زبان را تا یک سال به خاطر می‌سپارد و حافظه نشست از تکرار انیمیشن آغازین در همان تب جلوگیری می‌کند. API تماس برای محدود کردن ارسال مکرر، هش نمک‌دار آدرس شبکه را موقتاً ذخیره می‌کند. IP خام در پایگاه داده تماس ذخیره نمی‌شود. رکوردهای محدودسازی پس از ۱۵ دقیقه منقضی و در تلاش بعدی تماس حذف می‌شوند.",
          )}
        </p>
        <h2>
          {pick(
            locale,
            "Optional, minimal analytics",
            "آمارگیری اختیاری و محدود",
          )}
        </h2>
        <p>
          {pick(
            locale,
            "The portfolio records short-lived, cookieless activity so its private dashboard can show visits, opened projects or media, and clicks or use of the provided contact-copy buttons. A random identifier lasts only for the current browser tab. Cloudflare supplies an approximate country, region and city. The network address is converted to a salted, non-reversible identifier used only for approximate unique counts; the raw IP address is not stored. Session and event details are retained for up to 90 days, while anonymous daily totals may remain for 365 days. Use “Cookie preferences” in the footer at any time; choosing “Essential only” stops future events on that browser.",
            "برای نمایش فعالیت در داشبورد خصوصی، بازدیدها، پروژه‌ها یا رسانه‌های بازشده و کلیک یا استفاده از دکمه‌های کپی اطلاعات تماس به‌صورت کوتاه‌مدت و بدون کوکی ثبت می‌شود. شناسه تصادفی فقط تا بسته‌شدن تب مرورگر باقی می‌ماند. Cloudflare کشور، استان و شهر تقریبی را فراهم می‌کند. آدرس شبکه فقط به یک شناسه نمک‌دار و غیرقابل‌بازگشت برای شمارش تقریبی تبدیل می‌شود و IP خام ذخیره نمی‌شود. جزئیات نشست و رخدادها حداکثر ۹۰ روز و شمارنده‌های روزانه ناشناس تا ۳۶۵ روز نگهداری می‌شوند. از «تنظیمات کوکی» می‌توانید هر زمان «فقط موارد ضروری» را انتخاب کنید تا رخدادهای بعدی در همان مرورگر متوقف شود.",
          )}
        </p>
        <h2>
          {pick(
            locale,
            "Hosting and external links",
            "میزبانی و لینک‌های بیرونی",
          )}
        </h2>
        <p>
          {pick(
            locale,
            "The site uses Cloudflare and GitHub Pages. Hosting providers process requests and may keep operational or security logs under their own policies. Some videos load from GitHub Pages. Following GitHub, Instagram, Telegram, WhatsApp or project-demo links takes you to services with their own privacy practices.",
            "سایت از Cloudflare و GitHub Pages استفاده می‌کند. میزبان‌ها درخواست‌ها را پردازش می‌کنند و ممکن است طبق سیاست خود گزارش‌های عملیاتی یا امنیتی نگه دارند. بعضی از ویدئوها از GitHub Pages بارگیری می‌شوند. با ورود به GitHub، اینستاگرام، تلگرام، واتس‌اپ یا دموی پروژه‌ها، سیاست حریم خصوصی همان سرویس‌ها اعمال می‌شود.",
          )}
        </p>
        <h2>{pick(locale, "Your choices", "انتخاب‌های شما")}</h2>
        <p>
          {pick(
            locale,
            "You can use the portfolio without analytics, clear saved preferences in your browser, contact me without the form, or request access to or deletion of a message you sent. I may need enough information to identify your message before acting on a request. This notice may change as the portfolio changes.",
            "می‌توانید بدون آمارگیری از سایت استفاده کنید، تنظیمات ذخیره‌شده مرورگر را پاک کنید، بدون فرم با من تماس بگیرید یا دسترسی و حذف پیام خود را درخواست کنید. برای رسیدگی به درخواست ممکن است اطلاعات کافی برای شناسایی پیام لازم باشد. این اطلاعیه ممکن است هم‌زمان با تغییر سایت به‌روزرسانی شود.",
          )}
        </p>
      </main>
      <Footer locale={locale} />
    </>
  );
}

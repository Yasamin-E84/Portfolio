"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { pick, type Locale } from "@/lib/content";
import {
  services,
  estimate,
  money,
  stageLabels,
  stages,
  net,
  emailDraft,
  type OrderView,
} from "@/lib/enquiry";

const endpoint = (process.env.NEXT_PUBLIC_ADMIN_ORIGIN || "") + "/api/orders";
const mirror = !!process.env.NEXT_PUBLIC_BASE_PATH;
async function receipt(file: File) {
  if (
    !file ||
    file.size > 10000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error();
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1550 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (const q of [0.9, 0.75, 0.55]) {
    const encoded = canvas.toDataURL("image/jpeg", q);
    if (encoded.length <= 1200000) return encoded;
  }
  throw Error();
}
export function ProjectDesk({ locale }: { locale: Locale }) {
  const t = (en: string, fa: string) => pick(locale, en, fa);
  const [service, setService] = useState(services[0]),
    [extra, setExtra] = useState(false),
    [tracking, setTracking] = useState(false);
  const [item, setItem] = useState<OrderView | null>(null),
    [key, setKey] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const pending = useRef("");
  const panel = useRef<HTMLDivElement>(null);
  const { base, high, days, maxDays } = estimate(service.id, locale, extra);
  const label = t("business days", "روز کاری");
  const linked =
    "https://yasamin-soraghi.pages.dev/" +
    locale +
    "/pricing/?service=" +
    service.id +
    (extra ? "&extra=1" : "");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const selected = services.find((s) => s.id === params.get("service"));
      if (selected) setService(selected);
      setExtra(params.get("extra") === "1");
      setTracking(window.location.hash === "#track");
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function switchMode(mode: boolean) {
    setTracking(mode);
    pending.current = "";
    setItem(null);
    setKey("");
    setCopied(false);
    setError("");
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (mode ? "#track" : ""),
    );
  }
  async function send(action: "create" | "track" | "receipt", data?: FormData) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (action === "create") pending.current ||= crypto.randomUUID();
      const access =
        action === "create" ? pending.current : key.trim().toLowerCase();
      const params =
        action === "create"
          ? {
              name: data?.get("name"),
              email: data?.get("email"),
              brief: data?.get("brief"),
              invited: data?.get("invited"),
              website: data?.get("website"),
              locale,
              service: service.id,
              extra,
            }
          : action === "receipt"
            ? {
                image: await receipt(data?.get("receipt") as File),
                version: item?.version,
              }
            : {};
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...params, key: access, action }),
      });
      if (!response.ok) {
        setError(
          response.status === 422
            ? t(
                "The referral is invalid or this is not your first order. Check the code or remove it.",
                "کد معرفی معتبر نیست یا سفارش اول شما نیست. کد را بررسی یا حذف کنید.",
              )
            : response.status === 429
              ? t(
                  "Too many requests. Try again in 15 minutes.",
                  "۱۵ دقیقه دیگر دوباره امتحان کنید.",
                )
              : response.status === 409
                ? t(
                    "The quote changed. Refresh the status first.",
                    "وضعیت سفارش را دوباره بگیرید.",
                  )
                : response.status === 404 || response.status === 400
                  ? t(
                      "Check the private code or form fields and try again.",
                      "کد خصوصی یا اطلاعات فرم را بررسی کنید.",
                    )
                  : t(
                      "Service unavailable. Email me instead.",
                      "سرویس موقتاً در دسترس نیست. ایمیل بزنید.",
                    ),
        );
        return;
      }
      setItem(await response.json());
      setTracking(true);
      setKey(access);
      pending.current = "";
      requestAnimationFrame(() =>
        panel.current?.scrollIntoView({ block: "start" }),
      );
    } catch {
      setError(
        action === "receipt"
          ? t(
              "Check the image and your connection, then refresh.",
              "عکس و اتصال را بررسی و وضعیت را تازه کنید.",
            )
          : t(
              "Couldn’t reach the project desk. Retry or email me.",
              "ارتباط برقرار نشد. دوباره تلاش کنید یا ایمیل بزنید.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="section-shell desk">
      <header>
        <p className="eyebrow">
          {t("YASAMIN / PROJECT DESK", "یاسمین / میز پروژه")}
        </p>
        <h1>
          {tracking
            ? t("Your project", "پروژه شما")
            : t("Pricing & timelines", "هزینه و زمان تحویل")}
        </h1>
        <p>
          {tracking
            ? t(
                "Use the private code you received after submitting your brief.",
                "کد خصوصی را که پس از ثبت درخواست دریافت کردید وارد کنید.",
              )
            : t(
                "Choose a starting point. I’ll confirm the scope, price and start date in writing before you pay.",
                "خدمت را انتخاب کنید. پیش از پرداخت، جزئیات کار، هزینه و تاریخ شروع را کتبی تأیید می‌کنم.",
              )}
        </p>
        <nav>
          {[false, true].map((mode) => (
            <button
              type="button"
              key={String(mode)}
              disabled={busy}
              aria-pressed={tracking === mode}
              onClick={() => {
                if (mode !== tracking || item) switchMode(mode);
              }}
            >
              {mode
                ? t("Track a project", "پیگیری پروژه")
                : t("New project", "پروژه جدید")}
            </button>
          ))}
        </nav>
      </header>
      <div className={tracking ? "desk-single" : "desk-grid"} ref={panel}>
        {!tracking && (
          <div>
            <h2>{t("What do you need?", "چه چیزی نیاز دارید؟")}</h2>
            <div className="desk-services">
              {services.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={service.id === s.id}
                  onClick={() => {
                    setService(s);
                    if (matchMedia("(max-width:800px)").matches)
                      panel.current
                        ?.querySelector(".desk-sheet")
                        ?.scrollIntoView({ block: "start" });
                  }}
                >
                  <span>0{i + 1}</span>
                  <strong>{s[locale]}</strong>
                  <small>
                    {t("from ", "از ")}
                    {money(locale === "fa" ? s.irr : s.usd, locale)} ·{" "}
                    {s.days.toLocaleString(locale)} {label}
                  </small>
                </button>
              ))}
            </div>
            <p className="desk-note">
              {t(
                "Includes one revision round. Work starts when the brief and assets are ready. Hosting, licenses, extra integrations and waiting for feedback are separate.",
                "یک دور اصلاح در قیمت لحاظ شده است. زمان از آماده شدن شرح کار و فایل‌ها حساب می‌شود. هاست، مجوزها، اتصال‌های اضافه و انتظار برای بازخورد جدا هستند.",
              )}
            </p>
            <Link className="text-link" href={`/${locale}/journal`}>
              {t("How to plan your project", "راهنمای شروع همکاری")} ↗
            </Link>
          </div>
        )}
        <section className="desk-sheet">
          {mirror && tracking ? (
            <a className="button button-dark" href={linked + "#track"}>
              {t("Open private tracking", "ورود به پیگیری خصوصی")} ↗
            </a>
          ) : tracking ? (
            item ? (
              <>
                <p className="eyebrow">
                  {services.find((s) => s.id === item.service)?.[locale]} ·{" "}
                  {item.id.slice(0, 8)}
                </p>
                <h2>{stageLabels[locale][stages.indexOf(item.stage)]}</h2>
                {item.stage !== "closed" && (
                  <progress
                    max={5}
                    value={stages.indexOf(item.stage) + 1}
                    aria-label={t("Project stage", "مرحله پروژه")}
                  />
                )}
                <p>
                  {t(
                    "Save this private code now. It won’t be emailed. Anyone with it can open this project.",
                    "همین حالا کد خصوصی را ذخیره کنید. ایمیل نمی‌شود و هر کسی با این کد به وضعیت پروژه دسترسی دارد.",
                  )}
                </p>
                <code dir="ltr">{key}</code>
                <button
                  className="text-link"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(key);
                      setCopied(true);
                    } catch {
                      setError(
                        t(
                          "Select and copy the code above.",
                          "کد بالا را انتخاب و کپی کنید.",
                        ),
                      );
                    }
                  }}
                >
                  {copied
                    ? t("Copied", "کپی شد")
                    : t("Copy private code", "کپی کد خصوصی")}
                </button>
                <p style={{ whiteSpace: "pre-wrap" }}>{item.note}</p>
                {item.discount > 0 && (
                  <p>
                    {t(
                      "5% referral discount applied",
                      "۵٪ تخفیف معرفی اعمال شد",
                    )}
                  </p>
                )}
                {item.amount > 0 && (
                  <strong>
                    {t("Quote", "مبلغ پیشنهادی")} ·{" "}
                    <bdi>
                      {money(net(item.amount, item.discount), item.locale)}
                    </bdi>
                  </strong>
                )}
                <p>
                  {
                    {
                      none: t(
                        "No payment requested.",
                        "فعلاً پرداختی لازم نیست.",
                      ),
                      due: t(
                        "Pay only after agreeing to the written quote.",
                        "فقط بعد از توافق کتبی پرداخت کنید.",
                      ),
                      checking: t(
                        "Receipt awaiting my review.",
                        "رسید در انتظار بررسی من است.",
                      ),
                      retry: t(
                        "Please check the transfer and upload a corrected receipt.",
                        "انتقال وجه را بررسی و رسید درست را ارسال کنید.",
                      ),
                      paid: t("Payment confirmed.", "پرداخت تأیید شد."),
                    }[item.payment]
                  }
                </p>
                {item.destination &&
                  (item.locale === "en" ? (
                    <>
                      <a
                        className="button button-dark"
                        target="_blank"
                        rel="noreferrer"
                        href={item.destination}
                      >
                        {t("Pay via Yekpay", "پرداخت با یک‌پی")} ↗
                      </a>
                      <p>
                        {t(
                          "The recipient is Fatemeh Soraghi. If the currency differs, confirm the exact amount with me first. I verify payment manually.",
                          "گیرنده فاطمه سراقی است. اگر ارز متفاوت است ابتدا مبلغ را با من هماهنگ کنید. پرداخت دستی تأیید می‌شود.",
                        )}
                      </p>
                      <a className="text-link" href={emailDraft(locale)}>
                        {t(
                          "Checkout unavailable? Email me before paying",
                          "مشکل در پرداخت؟ پیش از واریز به من ایمیل بزنید",
                        )}
                      </a>
                    </>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void send("receipt", new FormData(e.currentTarget));
                      }}
                    >
                      <label>
                        {t("Card transfer only", "فقط کارت به کارت")}
                        <code dir="ltr">
                          {item.destination.replace(/(.{4})/g, "$1 ")}
                        </code>
                      </label>
                      <label>
                        {t(
                          "Receipt photo · hide unrelated details · up to 10 MB",
                          "عکس رسید تا ۱۰ مگابایت، اطلاعات غیرضروری را بپوشانید",
                        )}
                        <input
                          name="receipt"
                          required
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                        />
                      </label>
                      <button className="button button-dark" disabled={busy}>
                        {t("Send for review", "ارسال برای بررسی")}
                      </button>
                    </form>
                  ))}
                {item.referral && (
                  <p>
                    {t(
                      "Share only this referral code for a friend’s first order",
                      "برای تخفیف اولین سفارش دوستتان فقط این کد معرفی را بدهید",
                    )}{" "}
                    <bdi>{item.referral}</bdi>
                  </p>
                )}
                <p>{new Date(item.updated * 1000).toLocaleString(locale)}</p>
                <button
                  className="text-link"
                  disabled={busy}
                  onClick={() => void send("track")}
                >
                  {t("Refresh status", "به‌روزرسانی وضعیت")} ↻
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send("track");
                }}
              >
                <label>
                  {t("Private tracking code", "کد خصوصی پیگیری")}
                  <input
                    dir="ltr"
                    value={key}
                    required
                    autoComplete="off"
                    maxLength={48}
                    onChange={(e) => setKey(e.target.value)}
                  />
                </label>
                <button className="button button-dark" disabled={busy}>
                  {t("View progress", "مشاهده وضعیت")} ↗
                </button>
              </form>
            )
          ) : (
            <>
              <h2>{service[locale]}</h2>
              <p>{service.scope[locale === "fa" ? 1 : 0]}</p>
              <label className="desk-extra">
                <input
                  type="checkbox"
                  checked={extra}
                  disabled={busy}
                  onChange={(e) => setExtra(e.target.checked)}
                />
                {t(
                  "Add a second language (+25%, translation supplied by you)",
                  "زبان دوم (۲۵٪ اضافه، ترجمه با شما)",
                )}
              </label>
              <div className="desk-price" aria-live="polite">
                <strong>
                  {money(base, locale)} {t("–", "تا")} {money(high, locale)}
                </strong>
                <span>
                  <bdi dir="ltr">
                    {days.toLocaleString(locale)}–
                    {maxDays.toLocaleString(locale)}
                  </bdi>{" "}
                  {label}
                </span>
              </div>
              {mirror ? (
                <a className="button button-dark" href={linked}>
                  {t("Request a quote", "درخواست پیشنهاد")} ↗
                </a>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send("create", new FormData(e.currentTarget));
                  }}
                >
                  <label>
                    {t("Name", "نام")}
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={90}
                      autoComplete="name"
                    />
                  </label>
                  <label>
                    {t("Email", "ایمیل")}
                    <input
                      type="email"
                      dir="ltr"
                      name="email"
                      required
                      autoComplete="email"
                      maxLength={254}
                    />
                  </label>
                  <label>
                    {t(
                      "What should it do, and by when?",
                      "چه کاری انجام دهد و تا چه زمانی؟",
                    )}
                    <textarea
                      name="brief"
                      minLength={20}
                      maxLength={2500}
                      required
                      rows={3}
                      placeholder={t(
                        "Include your goal and what’s ready. At least 20 characters.",
                        "هدف و فایل‌های آماده را در حداقل ۲۰ نویسه بنویسید.",
                      )}
                    />
                  </label>
                  <label>
                    {t("Referral code (optional)", "کد معرفی (اختیاری)")}
                    <input
                      name="invited"
                      dir="ltr"
                      maxLength={12}
                      pattern="[a-fA-F0-9]{12}"
                    />
                  </label>
                  <input type="hidden" name="website" value="" />
                  <p>
                    {t(
                      "A code from a past client saves 5% on your first quote. One code per order. No payment now.",
                      "با کد مشتری قبلی، ۵٪ تخفیف روی اولین سفارش بگیرید. هر سفارش یک کد دارد. فعلاً پرداختی لازم نیست.",
                    )}{" "}
                    <Link href={`/${locale}/privacy`}>
                      {t("Privacy", "حریم خصوصی")}
                    </Link>
                  </p>
                  <button className="button button-dark" disabled={busy}>
                    {t("Request my quote", "ثبت درخواست")} ↗
                  </button>
                </form>
              )}
            </>
          )}
          {busy && <p role="status">…</p>}
          {error && <p role="alert">{error}</p>}
        </section>
      </div>
      <p className="desk-help">
        {t("Have a different project in mind?", "پروژه دیگری در نظر دارید؟")}{" "}
        <a href={emailDraft(locale)} className="text-link">
          {t("Email me", "ایمیل بزنید")} ↗
        </a>
      </p>
    </div>
  );
}

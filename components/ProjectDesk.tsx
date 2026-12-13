"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { pick, type Locale } from "@/lib/content";
import {
  services,
  optionsFor,
  optionCost,
  contactDraft,
  estimate,
  money,
  stageLabels,
  stages,
  net,
  emailDraft,
  type OrderView,
} from "@/lib/enquiry";

const endpoint = (process.env.NEXT_PUBLIC_ADMIN_ORIGIN || "") + "/api/orders";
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
export function ProjectDesk({
  locale,
  client = false,
}: {
  locale: Locale;
  client?: boolean;
}) {
  const t = (en: string, fa: string) => pick(locale, en, fa);
  const [service, setService] = useState(services[0]),
    [extra, setExtra] = useState(0),
    [tracking, setTracking] = useState(client),
    [step, setStep] = useState(0);
  const [item, setItem] = useState<OrderView | null>(null),
    [key, setKey] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const pending = useRef("");
  const panel = useRef<HTMLDivElement>(null);
  const { base, high, days, maxDays } = estimate(service.id, locale, extra);
  const label = t("business days", "روز کاری");
  const price = locale === "fa" ? service.irr : service.usd;
  const choices = optionsFor(service.id);
  const current = choices.filter((opt) => opt.bit & extra);
  const go = (next: number) => {
    setStep(next);
    setError("");
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  };
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const params = new URLSearchParams(location.search);
      const choice = services.find((v) => v.id === params.get("service"));
      if (choice && !client) {
        setService(choice);
        setStep(1);
        setExtra(
          Number(params.get("extra")) &
            optionsFor(choice.id).reduce((a, b) => a | b.bit, 0),
        );
      }
      setTracking(client || location.hash === "#track");
    });
    return () => cancelAnimationFrame(frame);
  }, [client]);
  function signOut() {
    setKey("");
    setItem(null);
    pending.current = "";
    setCopied(false);
    setError("");
    if (!client) {
      setTracking(false);
      setStep(0);
      setExtra(0);
      window.history.replaceState(null, "", location.pathname);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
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
      pending.current = "";
      setKey(access);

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

  const steps = [
    t("Package", "بسته"),
    t("Options", "امکانات"),
    t("Your brief", "شرح پروژه"),
  ];
  const help = (
    <div className="desk-help">
      <strong>{t("Prefer to talk first?", "اول صحبت کنیم؟")}</strong>
      <a
        href={
          "https://t.me/Foryxo?text=" + encodeURIComponent(contactDraft(locale))
        }
        target="_blank"
        rel="noreferrer"
      >
        Telegram ↗
      </a>
      <a
        href={
          "https://wa.me/989109855546?text=" +
          encodeURIComponent(contactDraft(locale))
        }
        target="_blank"
        rel="noreferrer"
      >
        WhatsApp ↗
      </a>
      <a href={emailDraft(locale)}>{t("Email", "ایمیل")} ↗</a>
      <Link href={"/" + locale + "#contact"}>
        {t("Message me here", "پیام در سایت")} ↗
      </Link>
    </div>
  );
  const status = (
    <>
      {busy && <p role="status">{t("Please wait…", "لطفاً صبر کنید…")}</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
  return (
    <div className="section-shell desk">
      <header>
        <p className="eyebrow">
          {t("YASAMIN / PROJECT DESK", "یاسمین / میز پروژه")}
        </p>
        <h1>
          {tracking
            ? item
              ? t("Your project", "پروژه شما")
              : t("Client login", "ورود مشتری")
            : t("Pricing & timelines", "هزینه و زمان تحویل")}
        </h1>
        <p>
          {tracking
            ? item
              ? t(
                  "Here’s the latest on your request.",
                  "آخرین وضعیت درخواست شما",
                )
              : t(
                  "Enter the private code you received when you requested a quote. Each code opens one project.",
                  "کد خصوصی را که بعد از ثبت درخواست دریافت کردید وارد کنید. هر کد برای یک پروژه است.",
                )
            : t(
                "Pick a package, adjust the scope and get an estimate. I’ll confirm the quote and start date in writing before you pay.",
                "بسته را انتخاب کنید و با تغییر امکانات، برآورد هزینه و زمان را ببینید. پیش از پرداخت، مبلغ و تاریخ شروع را کتبی تأیید می‌کنم.",
              )}
        </p>
        {tracking && (
          <Link
            className="text-link"
            href={"/" + locale + "/pricing"}
            onClick={() => {
              if (!client) {
                signOut();
                go(0);
              }
            }}
          >
            {t("Start another project", "شروع پروژه جدید")} ↗
          </Link>
        )}
      </header>
      {!tracking && help}
      <div ref={panel} className={tracking ? "desk-single" : "builder"}>
        {tracking ? (
          <section className="desk-sheet">
            {item ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  className="text-link"
                  onClick={signOut}
                >
                  {t("Log out", "خروج")}
                </button>
                <p className="eyebrow">
                  {services.find((s) => s.id === item.service)?.[locale]} ·{" "}
                  {item.id.slice(0, 8)}
                </p>
                <h2>{stageLabels[locale][stages.indexOf(item.stage)]}</h2>
                <p>
                  {optionsFor(item.service)
                    .filter((o) => o.bit & item.extra)
                    .map((o) => o[locale])
                    .join(" · ")}
                </p>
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
                  {t("Log in to my project", "ورود به پروژه")} ↗
                </button>
              </form>
            )}
            {status}
          </section>
        ) : (
          <>
            <ol className="desk-steps">
              {steps.map((v, i) => (
                <li key={v}>
                  <button
                    type="button"
                    disabled={busy || i > step}
                    aria-current={i === step ? "step" : undefined}
                    onClick={() => go(i)}
                  >
                    <span>{(i + 1).toLocaleString(locale)}</span>
                    {v}
                  </button>
                </li>
              ))}
            </ol>
            {step === 0 ? (
              <>
                {[services.slice(0, 4), services.slice(4)].map(
                  (group, index) => (
                    <section key={index} className="package-group">
                      <h2>
                        {index
                          ? t("Visual & motion", "طراحی و ویدئو")
                          : t("Web development", "توسعه وب")}
                      </h2>
                      <div className="packages">
                        {group.map((pkg, i) => {
                          const quote = estimate(pkg.id, locale, false);
                          return (
                            <article key={pkg.id} className="package">
                              <span
                                className="package-index"
                                aria-hidden="true"
                              >
                                0{i + 1 + 4 * index}
                              </span>
                              <h3>{pkg[locale]}</h3>
                              <p>{pkg.scope[locale === "fa" ? 1 : 0]}</p>
                              <small>{t("Starting at", "شروع از")}</small>
                              <strong>{money(quote.base, locale)}</strong>
                              <small>
                                <bdi dir="ltr">
                                  {quote.days.toLocaleString(locale)}–
                                  {quote.maxDays.toLocaleString(locale)}
                                </bdi>{" "}
                                {label}
                              </small>
                              <button
                                type="button"
                                data-package={pkg.id}
                                className="button button-dark"
                                onClick={() => {
                                  if (service.id !== pkg.id) setExtra(0);
                                  setService(pkg);
                                  go(1);
                                }}
                              >
                                {t("Build my quote", "انتخاب و برآورد")}{" "}
                                <span>↗</span>
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ),
                )}
                <div className="package-faq">
                  <h2>{t("Before you start", "پیش از شروع")}</h2>
                  <h3>
                    {t("What’s included?", "چه چیزهایی در قیمت لحاظ شده؟")}
                  </h3>
                  <p>
                    {t(
                      "Each package includes one revision. Delivery starts when the brief and assets are ready. I quote hosting, licences and extra integrations separately.",
                      "هر بسته شامل یک دور اصلاح است. زمان از آماده شدن شرح کار و فایل‌ها حساب می‌شود. هاست، مجوزها و اتصال‌های بیشتر جداگانه برآورد می‌شوند.",
                    )}
                  </p>
                  <h3>
                    {t(
                      "How do I track my project?",
                      "چطور پروژه را پیگیری کنم؟",
                    )}
                  </h3>
                  <p>
                    {t(
                      "Save the private code after submitting your brief. Use it to see your quote, updates and payment instructions.",
                      "بعد از ثبت درخواست کد خصوصی را ذخیره کنید. با آن مبلغ پیشنهادی، وضعیت پروژه و راهنمای پرداخت را می‌بینید.",
                    )}
                  </p>
                  <Link href={"/" + locale + "/client"} className="text-link">
                    {t("Client login", "ورود مشتری")} ↗
                  </Link>
                  <Link
                    href={"/" + locale + "/journal/welcome-to-the-field-notes"}
                    className="text-link"
                  >
                    {t("Planning guide", "راهنمای همکاری")} ↗
                  </Link>
                </div>
              </>
            ) : (
              <div className="desk-grid">
                <section className="desk-sheet">
                  <div hidden={step !== 1}>
                    <h2>{t("Choose extras", "امکانات تکمیلی")}</h2>
                    <p>
                      {t(
                        "All optional. One revision is already included.",
                        "همه موارد اختیاری‌اند. یک دور اصلاح در قیمت پایه لحاظ شده است.",
                      )}
                    </p>
                    {choices.map((o) => (
                      <label className="desk-extra" key={o.bit}>
                        <input
                          type="checkbox"
                          value={o.bit}
                          checked={!!(o.bit & extra)}
                          onChange={() => setExtra(extra ^ o.bit)}
                        />
                        <span>
                          <strong>{o[locale]}</strong>
                          <small>{o.detail[locale === "fa" ? 1 : 0]}</small>
                        </span>
                        <bdi>
                          +{money(optionCost(o, price, locale), locale)}
                        </bdi>
                      </label>
                    ))}
                    <button
                      type="button"
                      className="button button-dark"
                      onClick={() => go(2)}
                    >
                      {t("Continue to brief", "ادامه و شرح پروژه")} ↗
                    </button>
                  </div>
                  <div hidden={step !== 2}>
                    <h2>{t("Tell me about it", "درباره پروژه")}</h2>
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
                  </div>
                  {status}
                </section>
                <aside className="desk-summary">
                  <p className="eyebrow">
                    {t("YOUR ESTIMATE", "برآورد پروژه")}
                  </p>
                  <h2>{service[locale]}</h2>
                  <p>{service.scope[locale === "fa" ? 1 : 0]}</p>
                  <p className="price-row">
                    {t("Package", "بسته")}
                    <bdi>{money(price, locale)}</bdi>
                  </p>
                  {current.map((o) => (
                    <p className="price-row" key={o.bit}>
                      {o[locale]}
                      <bdi>+{money(optionCost(o, price, locale), locale)}</bdi>
                    </p>
                  ))}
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
                  <small>
                    {t(
                      "Final scope and price agreed in writing. No payment today.",
                      "توافق نهایی کتبی است. اکنون پرداخت لازم نیست.",
                    )}
                  </small>
                  <button
                    type="button"
                    className="text-link"
                    disabled={busy}
                    onClick={() => go(step - 1)}
                  >
                    ← {t("Back to ", "بازگشت به ")}
                    {steps[step - 1]}
                  </button>
                </aside>
              </div>
            )}
          </>
        )}
      </div>
      {(tracking || !step) && help}
    </div>
  );
}

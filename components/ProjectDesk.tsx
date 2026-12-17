"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { pick, type Locale } from "@/lib/content";
import {
  services,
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

import { ScopePicker } from "./ScopePicker";
import { ScopeSummary } from "./ScopeSummary";
import { OrderChat } from "./OrderChat";
import {
  scopeOptions,
  scopeEstimate,
  presetScope,
  type Scope,
} from "@/lib/scope";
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
  const [items, setItems] = useState<Scope>({}),
    [custom, setCustom] = useState(""),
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
  const {
    base,
    high,
    days,
    maxDays,
    subtotal: price,
    lines,
  } = scopeEstimate(items, locale, extra);
  const label = t("business days", "روز کاری");
  const choices = scopeOptions(items);
  const examples = [
    [
      "repair",
      "Fix a broken enquiry form",
      "رفع مشکل فرم تماس",
      "Trace one failed submission, fix the form and verify delivery on mobile and desktop.",
      "بررسی علت نرسیدن پیام، رفع یک ایراد فرم و تست ارسال در گوشی و دسکتاپ.",
    ],
    [
      "interactive",
      "Let visitors estimate a price",
      "محاسبه هزینه برای مشتری",
      "Turn your rate sheet into an interactive calculator for one service.",
      "تبدیل تعرفه یک خدمت به محاسبه‌گر تعاملی برای سایت شما.",
    ],
    [
      "pageDemo",
      "Launch a campaign page",
      "صفحه معرفی کمپین",
      "One mobile-friendly page with your offer, social proof and a booking link.",
      "یک صفحه واکنش‌گرا شامل پیشنهاد، تجربه مشتری و لینک رزرو.",
    ],
    [
      "directory",
      "Make your catalogue searchable",
      "جست‌وجو در کاتالوگ",
      "Search and filter an existing product list on mobile and desktop.",
      "جست‌وجو و فیلتر محصولات فعلی در موبایل و دسکتاپ.",
    ],
    [
      "student",
      "Storefront prototype",
      "نمونه اولیه فروشگاه",
      "Three React sections from a reference, with products from db.json.",
      "سه بخش صفحه اصلی با React از روی نمونه و محصولات از db.json.",
    ],
  ];
  const startId = useRef("custom");
  const depth = useRef(0);
  function change(next: Scope) {
    setItems(next);
    setExtra(extra & scopeOptions(next).reduce((mask, o) => mask | o.bit, 0));
    setError("");
  }
  function start(id: string) {
    startId.current = id;
    setItems(presetScope(id));
    setExtra(0);
    setCustom("");
    go(1);
  }
  const current = choices.filter((opt) => opt.bit & extra);
  const go = (next: number) => {
    if (next === step) return;
    if (next < step && depth.current >= step - next) {
      window.history.go(next - step);
      return;
    }
    if (next > step) {
      depth.current += 1;
      window.history.pushState(
        { deskDepth: depth.current },
        "",
        location.pathname + "?service=" + startId.current + "&step=" + next,
      );
    } else {
      depth.current = 0;
      window.history.replaceState(null, "", location.pathname);
    }
    setStep(next);
    setError("");
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  };
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const params = new URLSearchParams(location.search);
      if (client) return;
      const id = params.get("service");
      if (
        !client &&
        id &&
        (services.some((s) => s.id === id) ||
          [
            "repair",
            "student",
            "check",
            "interactive",
            "pageDemo",
            "directory",
          ].includes(id) ||
          id === "custom")
      ) {
        const preset = presetScope(id);
        startId.current = id;
        setItems(preset);
        setStep(1);
        setExtra(
          Number(params.get("extra")) &
            scopeOptions(preset).reduce((a, o) => a | o.bit, 0),
        );
      }
      setTracking(client || location.hash === "#track");
    });
    const path = location.pathname;
    function restore(e: PopStateEvent) {
      if (client || path !== location.pathname) return;
      const params = new URLSearchParams(location.search);
      const next = params.get("service")
        ? params.get("step") === "2"
          ? 2
          : 1
        : 0;
      depth.current = e.state?.deskDepth || 0;
      setStep(next);
      setError("");
      requestAnimationFrame(() =>
        panel.current?.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    }
    window.addEventListener("popstate", restore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", restore);
    };
  }, [client]);
  function signOut() {
    setKey("");
    setItem(null);
    pending.current = "";
    setCopied(false);
    setError("");
    if (!client) {
      setTracking(false);
      depth.current = 0;
      setStep(0);
      setExtra(0);
      setItems({});
      setCustom("");
      window.history.replaceState(null, "", location.pathname);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function send(
    action: "create" | "track" | "receipt" | "transaction",
    data?: FormData,
  ) {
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
              service: "custom",
              scope: { items, custom, budget: data?.get("budget") || "" },
              extra,
            }
          : action === "transaction"
            ? { tx: data?.get("tx"), version: item?.version }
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
                    "Refresh the quote and check that this transaction hasn’t already been submitted.",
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
      if (action === "create") {
        depth.current = 0;
        window.history.replaceState(null, "", location.pathname + "#track");
      }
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
    t("Start", "شروع"),
    t("Features", "امکانات"),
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
                "Choose just the pieces you need. I’ll confirm the total and start date in writing before you pay.",
                "فقط مواردی را که نیاز دارید انتخاب کنید. پیش از پرداخت، مبلغ و تاریخ شروع را کتبی تأیید می‌کنم.",
              )}
        </p>
        {tracking && (
          <Link
            className="text-link"
            href={"/" + locale + "/pricing"}
            onClick={() => {
              if (!client) {
                signOut();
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
                  {services.find((s) => s.id === item.service)?.[locale] ||
                    t("My project", "پروژه من")}{" "}
                  · {item.id.slice(0, 8)}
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
                <a
                  className="text-link"
                  download={"project-" + item.id.slice(0, 8) + ".txt"}
                  href={
                    "data:text/plain;charset=utf-8," +
                    encodeURIComponent(
                      "Private project code • " +
                        item.id.slice(0, 8) +
                        "\n" +
                        key +
                        "\n" +
                        location.origin +
                        location.pathname.replace(/pricing\/?$/, "client/"),
                    )
                  }
                >
                  {t("Save private code as a file", "ذخیره فایل کد خصوصی")} ↓
                </a>{" "}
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
                <ScopeSummary order={item} locale={locale} />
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
                        "Payment proof awaiting my review.",
                        "رسید در انتظار بررسی من است.",
                      ),
                      retry: t(
                        "Check with me before sending new payment proof.",
                        "قبل از ارسال دوباره رسید با من هماهنگ کنید.",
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
                {item.wallet && !!item.usdtCents && (
                  <form
                    className="transfer-box"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void send("transaction", new FormData(e.currentTarget));
                    }}
                  >
                    <h3>
                      {t("Pay with USDT", "پرداخت با تتر")} ·{" "}
                      <bdi>{(item.usdtCents / 100).toFixed(2)} USDT</bdi>
                    </h3>
                    <p>
                      {t(
                        "Only BNB Smart Chain (BEP20). Confirm the amount with me before sending. Use one payment method only. I verify the transfer manually.",
                        "فقط شبکه BNB Smart Chain (BEP20). قبل از انتقال مبلغ را با من تأیید کنید. فقط از یک روش پرداخت استفاده کنید. تأیید تراکنش دستی است.",
                      )}
                    </p>
                    <a
                      href="https://bscscan.com/token/0x55d398326f99059ff775485246999027b3197955"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("Check the token on BscScan", "بررسی توکن در BscScan")}{" "}
                      ↗
                    </a>
                    <code
                      dir="ltr"
                      style={{ overflowWrap: "anywhere", userSelect: "all" }}
                    >
                      {item.wallet}
                    </code>
                    <button
                      type="button"
                      className="text-link"
                      onClick={async (e) => {
                        const el = e.currentTarget;
                        try {
                          await navigator.clipboard.writeText(item.wallet!);
                          el.textContent = t("Copied", "کپی شد");
                        } catch {
                          setError(
                            t(
                              "Select the address to copy it.",
                              "آدرس را انتخاب و کپی کنید.",
                            ),
                          );
                        }
                      }}
                    >
                      {t("Copy receiving address", "کپی آدرس دریافت")}
                    </button>
                    <label>
                      {t(
                        "Transaction hash after payment",
                        "هش تراکنش پس از پرداخت",
                      )}
                      <input
                        name="tx"
                        dir="ltr"
                        pattern="0x[0-9a-fA-F]{64}"
                        maxLength={66}
                        required
                        placeholder="0x…"
                      />
                    </label>
                    <button className="button button-dark" disabled={busy}>
                      {t("Submit for review", "ارسال برای بررسی")}
                    </button>
                  </form>
                )}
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
                <OrderChat orderId={item.id} accessCode={key} locale={locale} />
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
            {!item && <Recovery locale={locale} />}
            {status}
          </section>
        ) : (
          <>
            {step === 0 && (
              <section className="start-guide">
                <h2>{t("Before you start", "پیش از شروع")}</h2>
                <div>
                  <div>
                    <h3>
                      {t("What’s included?", "چه چیزهایی در قیمت لحاظ شده؟")}
                    </h3>
                    <p>
                      {t(
                        "One revision per deliverable. Timing starts once I have your brief and files. Hosting and licences are separate.",
                        "برای هر خروجی یک دور اصلاح در نظر گرفته شده است. زمان از دریافت شرح کار و فایل‌ها شروع می‌شود. هزینه هاست و مجوزها جداست.",
                      )}
                    </p>
                    <Link
                      className="text-link"
                      href={
                        "/" + locale + "/journal/welcome-to-the-field-notes"
                      }
                    >
                      {t("Planning guide", "راهنمای همکاری")} ↗
                    </Link>
                  </div>
                  <div>
                    <h3>
                      {t(
                        "How do I track my project?",
                        "چطور پروژه را پیگیری کنم؟",
                      )}
                    </h3>
                    <p>
                      {t(
                        "Save the private code after you send your brief. Use it to chat with me, check progress and view your quote.",
                        "کد خصوصی را پس از ثبت درخواست ذخیره کنید. با این کد می‌توانید با من گفت‌وگو کنید، روند کار و مبلغ پیشنهادی را ببینید.",
                      )}
                    </p>
                    <Link className="text-link" href={"/" + locale + "/client"}>
                      {t("Client login", "ورود مشتری")} ↗
                    </Link>
                  </div>
                </div>
              </section>
            )}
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
                <div className="start-paths">
                  <article>
                    <h2>{t("Build your own", "انتخاب آزاد")}</h2>
                    <p>
                      {t(
                        "Start with a blank list. Combine design, code and video, or tell me about a request that isn’t listed.",
                        "از فهرست خالی شروع کنید. طراحی، کدنویسی و ویدئو را کنار هم بگذارید یا درخواست خارج از فهرست بنویسید.",
                      )}
                    </p>
                    <button
                      data-package="custom"
                      className="button button-dark"
                      onClick={() => start("custom")}
                    >
                      {t("Choose features", "انتخاب امکانات")} ↗
                    </button>
                    <div className="brief-hint">
                      <h3>
                        {t(
                          "Have a brief already?",
                          "شرح پروژه را آماده کرده‌اید؟",
                        )}
                      </h3>
                      <p>
                        {t(
                          "Send the reference, what’s working so far, your deadline and a budget you’re comfortable with. I’ll suggest the smallest version that meets your goal.",
                          "نمونه، بخش‌های آماده، مهلت و بودجه‌تان را بفرستید تا ساده‌ترین راه رسیدن به نتیجه را پیشنهاد کنم.",
                        )}
                      </p>
                      <p>
                        {t(
                          "For coursework, include the assessment criteria and the help your course allows. I can test your work and document issues while you keep authorship.",
                          "برای پروژه درسی، معیار ارزیابی و حدود همکاری مجاز را بفرستید. می‌توانم کارتان را تست کنم و ایرادها را گزارش بدهم تا اجرای پروژه با خودتان بماند.",
                        )}
                      </p>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => {
                          start("custom");
                          requestAnimationFrame(() =>
                            document
                              .querySelector<HTMLTextAreaElement>(
                                "[name=custom]",
                              )
                              ?.focus(),
                          );
                        }}
                      >
                        {t("Describe your project", "نوشتن شرح پروژه")} ↗
                      </button>
                    </div>
                  </article>
                  <article className="quick-list">
                    <h2>{t("What needs work?", "کدام بخش را بهتر کنیم؟")}</h2>
                    <p>
                      {t(
                        "Pick a starting point and change any part. Prices start at the amounts shown.",
                        "یک نمونه انتخاب کنید و جزئیاتش را تغییر دهید. مبلغ‌ها قیمت پایه‌اند.",
                      )}
                    </p>
                    {examples.map(([id, en, fa, desc, detail]) => {
                      const sample = scopeEstimate(presetScope(id), locale);
                      return (
                        <button
                          type="button"
                          key={id}
                          data-package={id}
                          onClick={() => start(id)}
                        >
                          <span>
                            {t(en, fa)} <small>{t(desc, detail)}</small>
                          </span>
                          <bdi>{money(sample.base, locale)} ↗</bdi>
                        </button>
                      );
                    })}
                  </article>
                </div>
                <p className="preset-intro">
                  {t(
                    "Or start with an example below. Every item can be changed or removed.",
                    "یا از یکی از نمونه‌های زیر شروع کنید. همه موارد قابل تغییر و حذف‌اند.",
                  )}
                </p>
                {[services.slice(0, 4), services.slice(4)].map(
                  (group, index) => (
                    <section key={index} className="package-group">
                      <h2>
                        {index
                          ? t("Design, 3D & motion", "طراحی، سه‌بعدی و موشن")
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
                                {String(i + 1 + 4 * index).padStart(2, "0")}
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
                              {["logo","3d-render","3d-animation"].includes(pkg.id) && (
                                <Link className="text-link sample-link" prefetch={false} href={"/"+locale+"/works?category="+pkg.id}>
                                  {t("View samples", "دیدن نمونه‌ها")} ↗
                                </Link>
                              )}
                              <button
                                type="button"
                                data-package={pkg.id}
                                className="button button-dark"
                                onClick={() => start(pkg.id)}
                              >
                                {t("Customize", "شخصی‌سازی")} <span>↗</span>
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ),
                )}
              </>
            ) : (
              <div className="desk-grid">
                <section className="desk-sheet">
                  <div hidden={step !== 1}>
                    {step === 1 && (
                      <ScopePicker
                        items={items}
                        change={change}
                        locale={locale}
                        custom={custom}
                        setCustom={setCustom}
                      />
                    )}
                    {choices.length > 0 && (
                      <h3 className="scope-extras">
                        {t("Optional extras", "امکانات تکمیلی")}
                      </h3>
                    )}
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
                      data-continue
                      onClick={() => {
                        if (!lines.length && !custom.trim()) {
                          setError(
                            t(
                              "Choose a feature or describe a custom request.",
                              "یک مورد انتخاب کنید یا درخواست اختصاصی بنویسید.",
                            ),
                          );
                          return;
                        }
                        go(2);
                      }}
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
                        {t(
                          "Email for replies and quotes",
                          "ایمیل برای دریافت اعلان پاسخ و قیمت",
                        )}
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
                        {t("Budget (optional, USD)", "بودجه به ریال (اختیاری)")}
                        <input
                          name="budget"
                          dir="auto"
                          maxLength={80}
                          placeholder={t(
                            "A range or spending limit",
                            "بازه یا سقف هزینه",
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
                      <p>
                        {t(
                          "Save the private code on the next screen. You’ll need it to read my reply and reopen the project.",
                          "کد خصوصی صفحه بعد را ذخیره کنید. برای خواندن پاسخ من و ورود دوباره به پروژه به آن نیاز دارید.",
                        )}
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
                  <h2>{t("Your selection", "انتخاب شما")}</h2>
                  {lines.map(({ item: part, qty, amount }) => (
                    <p key={part.id} className="price-row">
                      <span>
                        {part[locale]}{" "}
                        {qty > 1 ? " × " + qty.toLocaleString(locale) : ""}
                      </span>
                      <bdi>{money(amount, locale)}</bdi>
                    </p>
                  ))}
                  {custom.trim() && (
                    <p className="price-row">
                      {t(
                        "Custom request · quoted after review",
                        "درخواست اختصاصی · برآورد پس از بررسی",
                      )}
                    </p>
                  )}
                  {current.map((o) => (
                    <p className="price-row" key={o.bit}>
                      {o[locale]}
                      <bdi>+{money(optionCost(o, price, locale), locale)}</bdi>
                    </p>
                  ))}
                  {lines.length > 0 ? (
                    <div className="desk-price" aria-live="polite">
                      {custom.trim() && (
                        <small>
                          {t("Listed features only", "فقط امکانات فهرست‌شده")}
                        </small>
                      )}
                      <strong>
                        {money(base, locale)} {t("–", "تا")}{" "}
                        {money(high, locale)}
                      </strong>
                      <span>
                        <bdi dir="ltr">
                          {days.toLocaleString(locale)}–
                          {maxDays.toLocaleString(locale)}
                        </bdi>{" "}
                        {label}
                      </span>
                    </div>
                  ) : (
                    <p>
                      {custom.trim()
                        ? t(
                            "I’ll estimate the cost and time in our chat.",
                            "هزینه و زمان را در گفت‌وگو مشخص می‌کنم.",
                          )
                        : t(
                            "Add an item to see the price and timeline.",
                            "یک مورد اضافه کنید تا قیمت و زمان را ببینید.",
                          )}
                    </p>
                  )}
                  <small>
                    {t(
                      "We’ll agree on the scope and price first. Pay later via Yekpay or USDT on BNB Smart Chain.",
                      "پس از توافق کتبی، کارت‌به‌کارت با ارسال رسید یا تتر روی شبکه BNB Smart Chain.",
                    )}
                  </small>
                  <button
                    type="button"
                    className="text-link"
                    disabled={busy}
                    onClick={() => go(step - 1)}
                  >
                    ← {t("Back to ", "بازگشت به ")}
                    {step === 1 ? t("pricing", "تعرفه‌ها") : steps[step - 1]}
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

function Recovery({ locale }: { locale: Locale }) {
  const t = (en: string, fa: string) => pick(locale, en, fa);
  const [state, setState] = useState("idle");
  return (
    <details className="recover-key">
      <summary>
        {t("Lost your private code?", "کد خصوصی را گم کرده‌اید؟")}
      </summary>
      <p>
        {t(
          "Tell me which project you need. After verification I’ll send a new code only to the original order email. Never send a password.",
          "مشخصات پروژه را بفرستید. پس از بررسی، کد جدید فقط به ایمیل ثبت سفارش ارسال می‌شود. رمز عبور نفرستید.",
        )}
      </p>
      {state === "sent" ? (
        <p role="status">
          {t("Request sent for review.", "درخواست برای بررسی ارسال شد.")}
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setState("sending");
            try {
              const r = await fetch(endpoint.replace(/orders$/, "contact"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  locale,
                  name: form.get("name"),
                  email: form.get("email"),
                  message:
                    "[Project access recovery] " + form.get("description"),
                  website: "",
                }),
              });
              setState(r.ok ? "sent" : "error");
            } catch {
              setState("error");
            }
          }}
        >
          <label>
            {t("Name", "نام")}
            <input name="name" required minLength={2} maxLength={90} />
          </label>
          <label>
            {t("Order email", "ایمیل سفارش")}
            <input type="email" name="email" required maxLength={254} />
          </label>
          <label>
            {t("Project and approximate date", "موضوع و تاریخ تقریبی سفارش")}
            <input name="description" required minLength={5} maxLength={250} />
          </label>
          <button className="button button-dark" disabled={state === "sending"}>
            {t("Request a new code", "درخواست کد جدید")}
          </button>
          {state === "error" && (
            <p role="alert">
              {t(
                "Please retry later or email me.",
                "بعداً تلاش کنید یا ایمیل بزنید.",
              )}
            </p>
          )}
        </form>
      )}
    </details>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/order-chat";
import { pick, type Locale } from "@/lib/content";
import styles from "./OrderChat.module.css";

type Props = { orderId: string; locale: Locale } & (
  { admin: true; accessCode?: never } | { admin?: false; accessCode: string }
);
type Payload = { message?: { nonce: string; body: string }; before?: number };
type History = { messages: ChatMessage[]; older: boolean };

export function OrderChat(props: Props) {
  return <Thread key={props.orderId} {...props} />;
}

function Thread({ locale, orderId, accessCode, admin = false }: Props) {
  const t = (en: string, fa: string) => pick(locale, en, fa);
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [older, setOlder] = useState(false);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(0);
  const [sending, setSending] = useState(false);
  const root = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const active = useRef<AbortController | null>(null);
  const pending = useRef<Payload["message"]>(undefined);
  const latest = useRef(0);

  const load = useCallback(
    async (payload: Payload = {}) => {
      if (active.current && !payload.message) return;
      active.current?.abort();
      const controller = new AbortController();
      active.current = controller;
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(
          admin
            ? "/api/admin/orders/chat"
            : (process.env.NEXT_PUBLIC_ADMIN_ORIGIN || "") + "/api/orders/chat",
          {
            method: "POST",
            cache: "no-store",
            credentials: admin ? "same-origin" : "omit",
            signal: controller.signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId,
              ...(admin ? {} : { key: accessCode }),
              ...payload,
            }),
          },
        );
        if (!response.ok) throw response.status;
        const result: History = await response.json();
        if (controller !== active.current) return;
        const box = log.current;
        const height = box?.scrollHeight ?? 0;
        const bottom = !box || height - box.scrollTop - box.clientHeight < 45;
        const reset =
          !payload.before &&
          (!latest.current || (result.messages[0]?.id || 0) > latest.current);
        setItems((old) => {
          if (!old.length || reset) return result.messages;
          return payload.before
            ? [...result.messages, ...old]
            : [
                ...old,
                ...result.messages.filter((m) => m.id > old[old.length - 1].id),
              ];
        });
        if (payload.before || reset) setOlder(result.older);
        if (!payload.before) latest.current = result.messages.at(-1)?.id ?? 0;
        setReady(true);
        if (payload.message) {
          pending.current = undefined;
          setDraft("");
        }
        if (!pending.current) setError(0);
        requestAnimationFrame(() => {
          const current = log.current;
          if (!current) return;
          if (payload.before)
            current.scrollTop += current.scrollHeight - height;
          else if (bottom || payload.message)
            current.scrollTop = current.scrollHeight;
        });
      } catch (reason) {
        if (active.current === controller)
          setError(typeof reason === "number" ? reason : 503);
      } finally {
        clearTimeout(timer);
        if (active.current === controller) active.current = null;
        if (payload.message) setSending(false);
      }
    },
    [accessCode, admin, orderId],
  );

  useEffect(() => {
    const details = root.current?.closest("details");
    const refresh = () => {
      if (!document.hidden && (!details || details.open)) void load();
    };
    const initial = setTimeout(refresh, 0);
    const interval = setInterval(refresh, 15000);
    details?.addEventListener("toggle", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      details?.removeEventListener("toggle", refresh);
      document.removeEventListener("visibilitychange", refresh);
      active.current?.abort();
      active.current = null;
    };
  }, [load]);

  const title = t("Project chat", "گفت‌وگوی پروژه");
  return (
    <section
      ref={root}
      aria-label={title}
      className={styles.chat}
      data-admin={admin}
    >
      <div className={styles.head}>
        <strong>{title}</strong>
        <button type="button" disabled={sending} onClick={() => void load()}>
          {t("Refresh", "تازه‌سازی")} ↻
        </button>
      </div>
      {older && (
        <button
          type="button"
          disabled={sending}
          onClick={() => void load({ before: items[0]?.id })}
        >
          {t("Earlier messages", "پیام‌های قبلی")}
        </button>
      )}
      <div
        role="log"
        tabIndex={0}
        ref={log}
        aria-label={title}
        className={styles.log}
      >
        {!items.length && (
          <small>
            {ready
              ? t(
                  "Ask a question or share a project update.",
                  "سؤال یا توضیحات پروژه را اینجا بنویسید.",
                )
              : t("Loading…", "در حال دریافت…")}
          </small>
        )}
        {items.map((m) => {
          const mine = m.author === (admin ? "admin" : "client");
          const date = new Date(m.created * 1000);
          return (
            <article key={m.id} data-mine={mine}>
              <small>
                {mine
                  ? t("You", "شما")
                  : admin
                    ? "Client"
                    : t("Yasamin", "یاسمین")}{" "}
                ·{" "}
                <time dateTime={date.toISOString()}>
                  {date.toLocaleString(locale, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </small>
              <p dir="auto">{m.body}</p>
            </article>
          );
        })}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const body = draft.trim();
          if (!body || sending) return;
          if (pending.current?.body !== body)
            pending.current = { nonce: crypto.randomUUID(), body };
          setSending(true);
          void load({ message: pending.current });
        }}
      >
        <label>
          {t("Message", "پیام")}
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            readOnly={sending}
            rows={3}
            maxLength={1500}
            dir="auto"
            required
          />
        </label>
        <div className={styles.head}>
          <small>
            {t(
              "Keep passwords and payment details out of chat.",
              "رمز یا اطلاعات بانکی را در گفت‌وگو نفرستید.",
            )}
          </small>
          <button
            className={styles.send}
            disabled={!draft.trim() || sending}
            type="submit"
          >
            {sending ? t("Sending…", "در حال ارسال…") : t("Send", "ارسال")} ↗
          </button>
        </div>
        {error !== 0 && (
          <span role="alert">
            {error === 429
              ? t(
                  "Too many messages. Try again later.",
                  "تعداد پیام‌ها زیاد است. بعداً دوباره امتحان کنید.",
                )
              : error === 401 || error === 404
                ? t("Please sign in again.", "لطفاً دوباره وارد شوید.")
                : t(
                    "Chat unavailable. Please retry.",
                    "ارتباط برقرار نشد. دوباره تلاش کنید.",
                  )}
          </span>
        )}
      </form>
    </section>
  );
}

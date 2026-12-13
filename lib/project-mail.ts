import type { SqlDatabase } from "./db";
type Mail = {
  id: string;
  kind: "reply" | "quote" | "update";
  email: string;
  locale: "fa" | "en";
};
export function notice(row: Mail) {
  const fa = row.locale === "fa";
  const subject = fa
    ? {
        quote: "پیشنهاد قیمت پروژه آماده است",
        reply: "یاسمین به پیام شما پاسخ داد",
        update: "خبر تازه از پروژه شما",
      }[row.kind]
    : {
        quote: "Your project quote is ready",
        reply: "Yasamin replied to your project message",
        update: "An update on your project",
      }[row.kind];
  const url =
    "https://yasamin-soraghi.pages.dev/" + (fa ? "fa" : "en") + "/client/";
  const body = fa
    ? [
        "سلام،",
        subject,
        "برای دیدن جزئیات و ارسال پاسخ، با کد خصوصی پروژه وارد پنل شوید.",
        url,
        "اگر این درخواست را ثبت نکرده‌اید، این ایمیل را نادیده بگیرید.",
        "یاسمین سراقی",
      ]
    : [
        "Hello,",
        subject,
        "Use your private project code to read the details and reply in your client panel.",
        url,
        "If you didn’t request a project, you can ignore this email.",
        "Yasamin Soraghi",
      ];
  return { id: row.id, to: row.email, subject, body: body.join("\n\n") };
}
export async function nextMail(db: SqlDatabase, done?: string) {
  if (done) {
    await db
      .prepare("DELETE FROM project_mail WHERE id=? AND attempts>0")
      .bind(done)
      .run();
    return { ok: true };
  }
  // A failed send becomes available again after a bounded backoff.
  const row = await db
    .prepare(
      `UPDATE project_mail SET attempts=attempts+1,available=unixepoch()+min(3600,180*(1<<min(attempts,5)))
 WHERE id=(SELECT id FROM project_mail WHERE available<=unixepoch() ORDER BY available,rowid LIMIT 1)
 RETURNING id,kind,(SELECT email FROM project_orders WHERE id=project_mail.order_id) AS email,
 (SELECT locale FROM project_orders WHERE id=project_mail.order_id) AS locale`,
    )
    .first<Mail>();
  return row ? notice(row) : {};
}

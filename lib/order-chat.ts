import { z } from "zod";
import { readLimitedJson } from "./contact";
import type { SqlDatabase } from "./db";

const fields = {
  orderId: z.uuid(),
  before: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
  message: z
    .strictObject({
      nonce: z.uuidv4(),
      body: z
        .string()
        .trim()
        .min(1)
        .max(1500)
        .refine((value) => !value.includes("\0")),
    })
    .optional(),
};
export const clientChat = z.strictObject({ ...fields, key: z.uuidv4() });
export const adminChat = z.strictObject(fields);
export type ChatMessage = {
  id: number;
  author: "client" | "admin";
  body: string;
  created: number;
};

export function chatHeaders(request: Request, admin = false) {
  const origin = request.headers.get("origin");
  const allowed =
    origin === new URL(request.url).origin ||
    (!admin &&
      (origin === "https://yasamin-soraghi.pages.dev" ||
        origin === "https://yasamin-e84.github.io"));
  return new Headers({
    "Cache-Control": "private, no-store",
    Vary: "Origin",
    ...(origin && allowed
      ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
        }
      : {}),
  });
}

export async function parseChat(request: Request) {
  return readLimitedJson(request, 12000).catch(() => null);
}

// The insertion cap and retry guard are atomic, including simultaneous sends.
export const insertChat = `INSERT INTO project_chat(order_id,author,nonce,body,created)
  SELECT ?1,?2,?3,?4,?5
  WHERE (SELECT count(*) FROM project_chat WHERE order_id=?1 AND author=?2 AND created>?5-60)<10
    AND (SELECT count(*) FROM project_chat WHERE order_id=?1 AND author=?2 AND created>?5-86400)<150
  ON CONFLICT(order_id,author,nonce) DO NOTHING RETURNING id`;
export const historyChat = `SELECT id,author,body,created FROM project_chat
  WHERE order_id=? AND id<? ORDER BY id DESC LIMIT 31`;

export async function respondChat(
  db: SqlDatabase,
  data: z.infer<typeof adminChat>,
  headers: Headers,
  auth: { author: "admin" } | { author: "client"; hash: string },
) {
  const { orderId, message, before } = data;
  const reply = (value: unknown, status = 200) =>
    Response.json(value, { status, headers });
  const order = await (
    auth.author === "admin"
      ? db.prepare("SELECT id FROM project_orders WHERE id=?").bind(orderId)
      : db
          .prepare("SELECT id FROM project_orders WHERE id=? AND access_hash=?")
          .bind(orderId, auth.hash)
  ).first();
  if (!order) return reply({}, 404);
  if (message) {
    if (before) return reply({}, 400);
    const { nonce, body } = message;
    const sent = await db
      .prepare(insertChat)
      .bind(orderId, auth.author, nonce, body, Math.floor(Date.now() / 1000))
      .first();
    if (!sent) {
      const previous = await db
        .prepare(
          "SELECT body FROM project_chat WHERE order_id=? AND author=? AND nonce=?",
        )
        .bind(orderId, auth.author, nonce)
        .first<{ body: string }>();
      if (!previous) return reply({}, 429);
      if (previous.body !== body) return reply({}, 409);
    }
  }
  const history = db
    .prepare(historyChat)
    .bind(orderId, before ?? Number.MAX_SAFE_INTEGER) as unknown as {
    all(): Promise<{ results: ChatMessage[] }>;
  };
  const { results } = await history.all();
  return reply({
    messages: results.slice(0, 30).reverse(),
    older: results.length > 30,
  });
}

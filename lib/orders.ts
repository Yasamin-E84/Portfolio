import { validScope, scopeOptions, type Scope } from "./scope";
import { z } from "zod";
import { stages, services, optionsFor, type AdminOrder } from "./enquiry";
import type { SqlDatabase } from "./db";

export const requestSchema = z
  .object({
    action: z.literal("create"),
    key: z.uuidv4(),
    locale: z.enum(["fa", "en"]),
    name: z
      .string()
      .trim()
      .min(2)
      .max(90)
      .regex(/^[^\r\n]+$/),
    email: z.email().max(254).toLowerCase(),
    service: z
      .string()
      .refine((v) => v === "custom" || services.some((s) => s.id === v)),
    scope: z
      .object({
        items: z.custom<Scope>(validScope),
        custom: z.string().trim().max(1000),
        budget: z.string().trim().max(80).default(""),
      })
      .strict()
      .optional(),
    extra: z.union([z.boolean(), z.number().int().min(0).max(15)]),
    brief: z.string().trim().min(20).max(2500),
    invited: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^(?:[0-9A-F]{12})?$/),
    website: z.literal(""),
  })
  .strict()
  .refine(({ service, extra, scope }) => {
    if (service === "custom") {
      if (
        !scope ||
        !validScope(scope.items) ||
        (!Object.values(scope.items).some(Boolean) && !scope.custom)
      )
        return false;
      return (
        (Number(extra) &
          ~scopeOptions(scope.items).reduce((mask, o) => mask | o.bit, 0)) ===
        0
      );
    }
    return (
      !scope &&
      (Number(extra) &
        ~optionsFor(service).reduce((mask, o) => mask | o.bit, 0)) ===
        0
    );
  });
export const updateSchema = z
  .object({
    id: z.uuid(),
    version: z.number().int().positive(),
    stage: z.enum(stages),
    amount: z.number().int().min(0).max(1e12),
    usdtCents: z.number().int().min(0).max(100000000).optional(),
    destination: z.string().trim().max(400),
    note: z.string().trim().max(1200),
    decision: z.enum(["keep", "approve", "reject"]),
  })
  .strict();
export const orderFields =
  "id,usdtCents,txHash,locale,service,extra,scope,stage,payment,destination,amount,discount,note,created,updated,CASE WHEN payment='paid' AND stage='delivered' THEN referral ELSE '' END as referral, version";
export const createSql = `INSERT INTO project_orders(id,access_hash,name,email,locale,service,extra,brief,referral,invited,discount,created,updated,scope)
 SELECT ?,?,?,?,?,?,?,?,?,?,CASE WHEN ?='' THEN 0 ELSE 5 END,?,?,?
 WHERE ?='' OR (EXISTS (SELECT 1 FROM project_orders WHERE referral=? AND email<>? AND stage='delivered' AND payment='paid')
 AND NOT EXISTS (SELECT 1 FROM project_orders WHERE email=?))
 ON CONFLICT(access_hash) DO NOTHING`;
export async function createOrder(
  db: SqlDatabase,
  input: z.infer<typeof requestSchema>,
  hash: string,
  now: number,
) {
  const { name, email, locale, service, extra, brief, invited } = input;
  const referral = crypto
    .randomUUID()
    .replaceAll("-", "")
    .slice(0, 12)
    .toUpperCase();
  await db
    .prepare(createSql)
    .bind(
      crypto.randomUUID(),
      hash,
      name,
      email,
      locale,
      service,
      +extra,
      brief,
      referral,
      invited,
      invited,
      now,
      now,
      input.scope ? JSON.stringify(input.scope) : null,
      invited,
      invited,
      email,
      email,
    )
    .run();
}
export function paylink(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^https:\/\/pay\.ypaylink\.com\/personal-link\/[0-9]+\/[a-f0-9]{40}$/.test(
      value,
    )
  );
}

// Only the server may select the recipient for a new international payment.
export function resolveDestination(
  old: AdminOrder,
  requested: string,
  configured: unknown,
) {
  if (!requested || old.locale === "fa") return requested;
  if (requested !== "yekpay") return null;
  if (old.destination) return old.destination;
  return paylink(configured) ? configured : null;
}
export function transition(
  old: AdminOrder,
  input: z.infer<typeof updateSchema>,
) {
  const { decision, stage, amount, destination } = input;
  const locked = old.payment === "paid" || old.payment === "checking";
  const usdt = input.usdtCents ?? old.usdtCents ?? 0;
  if (usdt && (!amount || stage === "request")) return null;
  if (
    locked &&
    (usdt !== (old.usdtCents ?? 0) ||
      amount !== old.amount ||
      destination !== old.destination)
  )
    return null;
  if (
    destination &&
    (!amount ||
      (old.locale === "fa"
        ? !/^[0-9]{16}$/.test(destination)
        : !paylink(destination)))
  )
    return null;
  if (
    (stage === "request" && (amount || destination)) ||
    (stage === "quote" && !amount)
  )
    return null;
  let payment = locked ? old.payment : destination || usdt ? "due" : "none";
  if (decision === "approve") {
    if (
      old.payment !== "checking" &&
      !(old.locale === "en" && old.destination && old.payment === "due")
    )
      return null;
    if (
      usdt !== (old.usdtCents ?? 0) ||
      destination !== old.destination ||
      amount !== old.amount
    )
      return null;
    payment = "paid";
  }
  if (decision === "reject") {
    if (old.payment !== "checking") return null;
    payment = "retry";
  }
  if (stage === "closed" && payment === "checking") return null;
  if (stage === "closed" && payment !== "paid") payment = "none";
  if (stage === "delivered" && payment !== "paid") return null;
  return payment;
}
export function receiptBytes(data: string) {
  if (!data.startsWith("data:image/jpeg;base64,") || data.length > 1_200_000)
    return null;
  try {
    const bytes = Uint8Array.from(atob(data.slice(23)), (c) => c.charCodeAt(0));
    return bytes.length > 100 &&
      bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes[2] === 255 &&
      bytes.at(-2) === 255 &&
      bytes.at(-1) === 217
      ? bytes
      : null;
  } catch {
    return null;
  }
}

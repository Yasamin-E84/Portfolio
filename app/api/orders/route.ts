import { wakeOwner } from "@/lib/owner-push";
import { z } from "zod";
import {
  getBoundDatabase,
  getDatabaseServices,
  getCloudflareEnv,
} from "@/lib/db";
import { hashRateKey, readLimitedJson } from "@/lib/contact";
import {
  createOrder,
  orderFields,
  receiptBytes,
  requestSchema,
} from "@/lib/orders";
import type { OrderView } from "@/lib/enquiry";

function cors(request: Request) {
  const origin = request.headers.get("origin") || "";
  const allowed =
    origin === "https://yasamin-soraghi.pages.dev" ||
    origin === "https://yasamin-e84.github.io" ||
    origin === new URL(request.url).origin;
  return new Headers({
    "Cache-Control": "private, no-store",
    Vary: "Origin",
    ...(allowed
      ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
        }
      : {}),
  });
}
export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: cors(request) });
}
const operation = z.discriminatedUnion("action", [
  requestSchema,
  z.object({
    action: z.literal("transaction"),
    key: z.uuidv4(),
    version: z.number().int().positive(),
    tx: z
      .string()
      .trim()
      .regex(/^0x[a-fA-F0-9]{64}$/)
      .toLowerCase(),
  }),
  z.object({ action: z.literal("track"), key: z.uuidv4() }),
  z.object({
    action: z.literal("receipt"),
    key: z.uuidv4(),
    version: z.number().int().positive(),
    image: z.string().max(1200000),
  }),
]);
export async function POST(request: Request) {
  const headers = cors(request);
  const reply = (data: unknown, status = 200) =>
    Response.json(data, { status, headers });
  if (!headers.has("Access-Control-Allow-Origin")) return reply({}, 403);
  const input = operation.safeParse(
    await readLimitedJson(request, 1_201_000).catch(() => null),
  );
  if (!input.success) return reply({ error: "invalid" }, 400);
  const db = await getBoundDatabase(),
    services = await getDatabaseServices();
  if (!db || !services?.salt) return reply({ error: "offline" }, 503);
  const data = input.data;
  const now = Math.floor(Date.now() / 1000);
  const hash = await hashRateKey("project:" + data.key, services.salt);
  const wallet = String(
    (await getCloudflareEnv())?.USDT_BSC_ADDRESS ?? "",
  ).trim();
  const configured = /^0x[0-9A-Fa-f]{40}$/.test(wallet);
  if (data.action === "transaction") {
    if (!configured) return reply({}, 503);
    const changed = await db
      .prepare(
        "UPDATE OR IGNORE project_orders SET txHash=?,payment='checking',updated=?,version=version+1 WHERE access_hash=? AND version=? AND usdtCents>0 AND payment IN ('due','retry') AND stage!='closed' RETURNING id",
      )
      .bind(data.tx, now, hash, data.version)
      .first();
    if (!changed) return reply({ error: "refresh" }, 409);
  } else if (data.action === "create") {
    const rate = await hashRateKey(
      "order:" + (request.headers.get("cf-connecting-ip") || "local"),
      services.salt,
    );
    if (!(await services.store.reserveContact(rate, now)))
      return reply({ error: "limit" }, 429);
    await createOrder(db, data, hash, now);
  } else if (data.action === "receipt") {
    const bytes = receiptBytes(data.image);
    if (!bytes) return reply({ error: "invalid" }, 400);
    const changed = await db
      .prepare(
        "UPDATE project_orders SET receipt=?,txHash='',payment='checking',updated=?,version=version+1 WHERE access_hash=? AND version=? AND locale='fa' AND destination!='' AND payment IN ('due','retry') AND stage!='closed' RETURNING id",
      )
      .bind(bytes, now, hash, data.version)
      .first();
    if (!changed) return reply({ error: "refresh" }, 409);
  }
  const item = await db
    .prepare(
      "SELECT " + orderFields + " FROM project_orders WHERE access_hash=?",
    )
    .bind(hash)
    .first<OrderView>();
  if (!item)
    return data.action === "create"
      ? reply({ error: "referral" }, 422)
      : reply({ error: "unknown" }, 404);
  if (data.action !== "track") await wakeOwner();
  return reply({
    ...item,
    wallet:
      configured && item.usdtCents && ["due", "retry"].includes(item.payment)
        ? wallet
        : undefined,
    destination: ["due", "retry"].includes(item.payment)
      ? item.destination
      : "",
  });
}

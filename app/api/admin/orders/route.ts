import { requireAdmin, recordAudit } from "@/lib/admin-api";
import { readLimitedJson, hashRateKey } from "@/lib/contact";
import {
  orderFields,
  resolveDestination,
  transition,
  updateSchema,
} from "@/lib/orders";
import { getCloudflareEnv, getDatabaseServices } from "@/lib/db";
import type { AdminOrder } from "@/lib/enquiry";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const columns =
  orderFields +
  ",name,email,brief,invited,(SELECT author FROM project_chat WHERE order_id=project_orders.id ORDER BY id DESC LIMIT 1) AS lastAuthor";
export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const query = new URL(request.url).searchParams;
  const id = query.get("receipt");
  if (id) {
    const row = await auth.db
      .prepare(
        "SELECT receipt FROM project_orders WHERE id=? AND payment='checking'",
      )
      .bind(id)
      .first<{ receipt: number[] | ArrayBuffer }>();
    if (!row?.receipt) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(row.receipt), {
      headers: {
        ...headers,
        "Content-Type": "image/jpeg",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  }
  const offset = Math.max(0, parseInt(query.get("offset") || "0", 10) || 0);
  const stmt = auth.db
    .prepare(
      "SELECT " +
        columns +
        " FROM project_orders ORDER BY updated DESC,id LIMIT 31 OFFSET ?",
    )
    .bind(offset) as unknown as { all(): Promise<{ results: AdminOrder[] }> };
  return Response.json((await stmt.all()).results, { headers });
}
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403 });
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const raw = (await readLimitedJson(request).catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (
    raw?.action === "replace" &&
    typeof raw.id === "string" &&
    typeof raw.version === "number"
  ) {
    const svc = await getDatabaseServices();
    if (!svc?.salt) return new Response(null, { status: 503 });
    const code = crypto.randomUUID();
    const hash = await hashRateKey("project:" + code, svc.salt);
    const row = await auth.db
      .prepare(
        "UPDATE project_orders SET access_hash=?, version=version+1 WHERE id=? AND version=? RETURNING email",
      )
      .bind(hash, raw.id, raw.version)
      .first();
    if (!row) return new Response(null, { status: 409 });
    await recordAudit(auth.db, "order.replace", raw.id);
    return Response.json({ code, email: row.email }, { headers });
  }
  const input = updateSchema.safeParse(raw);
  if (!input.success) return new Response(null, { status: 400 });
  const data = input.data;
  const old = await auth.db
    .prepare("SELECT " + columns + " FROM project_orders WHERE id=?")
    .bind(data.id)
    .first<AdminOrder>();
  if (!old || old.version !== data.version)
    return new Response(null, { status: 409 });
  const destination = resolveDestination(
    old,
    data.destination,
    (await getCloudflareEnv())?.YEKPAY_PAYLINK,
  );
  if (destination === null) return new Response(null, { status: 422 });
  data.destination = destination;
  data.usdtCents ??= old.usdtCents || 0;
  if (
    data.usdtCents &&
    !/^0x[0-9a-fA-F]{40}$/.test(
      String((await getCloudflareEnv())?.USDT_BSC_ADDRESS ?? "").trim(),
    )
  )
    return new Response(null, { status: 422 });
  const payment = transition(old, data);
  if (!payment) return new Response(null, { status: 422 });
  const result = await auth.db
    .prepare(
      `UPDATE project_orders SET stage=?,usdtCents=?,txHash=CASE WHEN ?='retry' THEN '' ELSE txHash END,amount=?,destination=?,payment=?,note=?,receipt=CASE WHEN ?='checking' THEN receipt ELSE NULL END,updated=?,version=version+1 WHERE id=? AND version=? RETURNING id`,
    )
    .bind(
      data.stage,
      data.usdtCents,
      payment,
      data.amount,
      data.destination,
      payment,
      data.note,
      payment,
      Math.floor(Date.now() / 1000),
      data.id,
      data.version,
    )
    .first();
  if (!result) return new Response(null, { status: 409 });
  await recordAudit(
    auth.db,
    "order." + data.decision,
    data.id + " " + data.stage + " " + payment,
  );
  return Response.json({ ok: true }, { headers });
}

import { getBoundDatabase, getCloudflareEnv } from "@/lib/db";
import { secureTokenEqual } from "@/lib/mobile-auth";
import { nextMail } from "@/lib/project-mail";
import { readLimitedJson } from "@/lib/contact";
import { z } from "zod";
const schema = z.strictObject({
  done: z
    .string()
    .regex(/^[0-9a-f]{32}$/)
    .optional(),
});
export async function POST(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([a-f0-9-]{72})$/)?.[1];
  const hash = (await getCloudflareEnv())?.MAIL_SENDER_HASH;
  if (!token || typeof hash !== "string")
    return new Response(null, { status: 401 });
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  const actual = Array.from(new Uint8Array(digest), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
  if (!(await secureTokenEqual(actual, hash)))
    return new Response(null, { status: 401 });
  const input = schema.safeParse(
    await readLimitedJson(request, 512).catch(() => null),
  );
  if (!input.success) return new Response(null, { status: 400 });
  const db = await getBoundDatabase();
  if (!db) return new Response(null, { status: 503 });
  return Response.json(await nextMail(db, input.data.done), {
    headers: { "Cache-Control": "private, no-store" },
  });
}

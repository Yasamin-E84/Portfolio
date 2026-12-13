import { getBoundDatabase, getDatabaseServices } from "@/lib/db";
import { hashRateKey } from "@/lib/contact";
import {
  chatHeaders,
  clientChat,
  parseChat,
  respondChat,
} from "@/lib/order-chat";

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: chatHeaders(request) });
}
export async function POST(request: Request) {
  const headers = chatHeaders(request);
  const error = (status: number) => new Response(null, { status, headers });
  if (!headers.has("Access-Control-Allow-Origin")) return error(403);
  const parsed = clientChat.safeParse(await parseChat(request));
  if (!parsed.success) return error(400);
  const db = await getBoundDatabase(),
    services = await getDatabaseServices();
  if (!db || !services?.salt) return error(503);
  const hash = await hashRateKey("project:" + parsed.data.key, services.salt);
  return respondChat(db, parsed.data, headers, { author: "client", hash });
}

import { requireAdmin } from "@/lib/admin-api";
import {
  adminChat,
  chatHeaders,
  parseChat,
  respondChat,
} from "@/lib/order-chat";

export async function POST(request: Request) {
  const headers = chatHeaders(request, true);
  if (!headers.has("Access-Control-Allow-Origin"))
    return new Response(null, { status: 403, headers });
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;
  const parsed = adminChat.safeParse(await parseChat(request));
  if (!parsed.success) return new Response(null, { status: 400, headers });
  return respondChat(auth.db, parsed.data, headers, { author: "admin" });
}

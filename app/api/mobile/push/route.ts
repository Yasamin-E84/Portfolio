import { requireMobile } from "@/lib/mobile-auth";
import { readLimitedJson } from "@/lib/contact";
import { z } from "zod";

export async function POST(request: Request) {
  const auth = await requireMobile(request);
  if (auth.response) return auth.response;
  if (auth.device.id !== "portfolio-alerts-apk")
    return new Response(null, { status: 403 });
  const data = z
    .object({ token: z.string().regex(/^[a-zA-Z0-9_:\-]{40,1024}$/) })
    .safeParse(await readLimitedJson(request, 1500).catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  await auth.db
    .prepare(
      "INSERT INTO push_registration(id,token,updated) VALUES(1,?,unixepoch()) ON CONFLICT(id) DO UPDATE SET token=excluded.token,updated=excluded.updated WHERE token!=excluded.token",
    )
    .bind(data.data.token)
    .run();
  return new Response(null, { status: 204 });
}

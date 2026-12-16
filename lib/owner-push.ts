import { getBoundDatabase, getCloudflareEnv } from "./db";

const text = new TextEncoder();
const encode = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const part = (o: object) => encode(text.encode(JSON.stringify(o)));
let cached: { token: string; until: number } | undefined;
const endpoint = "https://oauth2.googleapis.com/token";
export async function authorize(sender: {
  private_key: string;
  client_email: string;
}) {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.until > now + 90) return cached.token;
  const input =
    part({ alg: "RS256", typ: "JWT" }) +
    "." +
    part({
      iss: sender.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: endpoint,
      iat: now,
      exp: now + 3600,
    });
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(
      atob(sender.private_key.replace(/-----[^-]+-----|\s/g, "")),
      (c) => c.charCodeAt(0),
    ),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    text.encode(input),
  );
  const r = await fetch(endpoint, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: input + "." + encode(new Uint8Array(signature)),
    }),
  });
  if (!r.ok) throw Error("Sender auth failed");
  const { access_token, expires_in } = (await r.json()) as {
    access_token: string;
    expires_in: number;
  };
  cached = { token: access_token, until: now + expires_in };
  return access_token;
}

async function notify() {
  const env = await getCloudflareEnv();
  if (typeof env?.FCM_SERVICE_ACCOUNT !== "string") return;
  const db = await getBoundDatabase();
  const row = await db
    ?.prepare("SELECT token FROM push_registration WHERE id=1")
    .first<{ token: string }>();
  if (!row || !db) return;
  const sender = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  // The feed finalizes whole seconds after a three-second window.
  const [bearer] = await Promise.all([
    authorize(sender),
    new Promise((resolve) => setTimeout(resolve, 3400)),
  ]);
  const r = await fetch(
    "https://fcm.googleapis.com/v1/projects/" +
      sender.project_id +
      "/messages:send",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + bearer,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token: row.token,
          data: { activity: "sync" },
          android: {
            priority: "HIGH",
            ttl: "3600s",
            collapse_key: "portfolio",
          },
        },
      }),
    },
  );
  if (!r.ok) {
    const json = (await r.json()) as {
      error?: { details?: { errorCode?: string }[] };
    };
    if (json.error?.details?.some((v) => v.errorCode === "UNREGISTERED"))
      await db
        .prepare("DELETE FROM push_registration WHERE token=?")
        .bind(row.token)
        .run();
    else console.warn("Push delivery failed", r.status);
  }
}

export async function wakeOwner() {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { ctx } = await getCloudflareContext({ async: true });
    ctx.waitUntil(notify().catch(() => console.warn("Push unavailable")));
  } catch {
    /* Polling still works outside the Worker. */
  }
}

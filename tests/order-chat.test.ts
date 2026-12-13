import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  adminChat,
  chatHeaders,
  clientChat,
  respondChat,
} from "../lib/order-chat";
import type { SqlDatabase } from "../lib/db";

const id = crypto.randomUUID(),
  key = crypto.randomUUID();
const message = { nonce: crypto.randomUUID(), body: "Hello!\nسلام" };
test("project chat rejects impersonation, malformed messages and untrusted sites", () => {
  const request = { orderId: id, key, message };
  assert.ok(clientChat.safeParse(request).success);
  assert.equal(adminChat.safeParse(request).success, false);
  assert.equal(
    clientChat.safeParse({ ...request, author: "admin" }).success,
    false,
  );
  for (const body of ["   ", "\0", "a".repeat(1501)])
    assert.equal(
      clientChat.safeParse({ ...request, message: { ...message, body } })
        .success,
      false,
    );
  for (const origin of [
    "https://yasamin-e84.github.io",
    "https://yasamin-soraghi.pages.dev",
    "https://example.org",
  ]) {
    const req = new Request("https://worker.test/api/orders/chat", {
      headers: { origin },
    });
    assert.equal(
      chatHeaders(req).get("Access-Control-Allow-Origin"),
      origin.endsWith("example.org") ? null : origin,
    );
    assert.equal(
      chatHeaders(req, true).get("Access-Control-Allow-Origin"),
      null,
    );
  }
});

test("private chat is scoped, idempotent, rate-limited and never copies messages to notifications", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    for (const file of [
      "0000_lethal_joystick",
      "0006_project_requests",
      "0007_project_chat",
    ])
      db.exec(readFileSync("drizzle/" + file + ".sql", "utf8"));
    db.prepare(
      "INSERT INTO project_orders(id,access_hash,name,email,locale,service,extra,brief,referral,created,updated) VALUES(?,?,'QA','a@example.com','fa','landing',0,'scope','invite',1,1)",
    ).run(id, "hash");
    const conn = {
      prepare(sql: string) {
        const query = db.prepare(sql);
        return {
          bind(...values: (string | number)[]) {
            // node:sqlite treats SQLite numbered parameters as named variables.
            const numbered = sql.includes("?1")
              ? Object.fromEntries(values.map((v, i) => ["?" + (i + 1), v]))
              : undefined;
            return {
              async first() {
                return (
                  (numbered ? query.get(numbered) : query.get(...values)) ||
                  null
                );
              },
              async all() {
                return { results: query.all(...values) };
              },
            };
          },
        };
      },
    } as unknown as SqlDatabase;
    const post = (data: Parameters<typeof respondChat>[1], hash = "hash") =>
      respondChat(conn, data, new Headers(), { author: "client", hash });
    const order = { orderId: id, message };
    assert.equal((await post(order, "wrong")).status, 404);
    assert.equal(
      (await post({ ...order, orderId: crypto.randomUUID() })).status,
      404,
    );
    assert.equal((await post(order)).status, 200);
    const retry = await (await post(order)).json();
    assert.equal(retry.messages.length, 1);
    assert.equal(
      (await post({ ...order, message: { ...message, body: "different" } }))
        .status,
      409,
    );
    const response = await respondChat(conn, order, new Headers(), {
      author: "admin",
    });
    const data = await response.json();
    assert.deepEqual(
      data.messages.map((m: { author: string }) => m.author),
      ["client", "admin"],
    );
    assert.equal(data.messages[1].body, message.body);
    assert.equal(
      db
        .prepare(
          "SELECT COUNT(*) n FROM contact_messages WHERE id LIKE 'chat-%'",
        )
        .get()?.n,
      1,
    );
    assert.ok(
      !JSON.stringify(
        db.prepare("SELECT * FROM contact_messages").all(),
      ).includes("Hello!"),
    );
    for (let i = 1; i < 10; i++)
      assert.equal(
        (
          await post({
            orderId: id,
            message: { ...message, nonce: crypto.randomUUID() },
          })
        ).status,
        200,
      );
    assert.equal(
      (
        await post({
          orderId: id,
          message: { ...message, nonce: crypto.randomUUID() },
        })
      ).status,
      429,
    );
    assert.equal((await post(order)).status, 200);
    for (let i = 0; i < 30; i++)
      db.prepare(
        "INSERT INTO project_chat(order_id,author,nonce,body,created) VALUES(?,'admin',?,'Older',1)",
      ).run(id, crypto.randomUUID());
    const history = await (await post({ orderId: id })).json();
    assert.equal(history.messages.length, 30);
    assert.ok(history.older);
    const previous = await (
      await post({ orderId: id, before: history.messages[0].id })
    ).json();
    assert.equal(previous.messages.length, 11);
    assert.equal(previous.older, false);
    assert.ok(previous.messages.at(-1).id < history.messages[0].id);
    db.prepare("DELETE FROM project_orders WHERE id=?").run(id);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM project_chat").get()?.n, 0);
  } finally {
    db.close();
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { nextMail } from "../lib/project-mail";
import { messageCopy } from "../lib/alert-copy";
import type { SqlDatabase } from "../lib/db";

test("an order and incoming chat alert the phone, only an admin reply and quote queue client notices", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    for (const name of [
      "0000_lethal_joystick",
      "0006_project_requests",
      "0007_project_chat",
      "0008_project_scope",
      "0009_project_mail",
    ])
      db.exec(readFileSync("drizzle/" + name + ".sql", "utf8"));
    const client = {
      prepare(sql: string) {
        const stmt = db.prepare(sql);
        return {
          first: async () => stmt.get(),
          bind: (value: string) => ({ run: async () => stmt.run(value) }),
        };
      },
    } as unknown as SqlDatabase;
    db.exec(
      "INSERT INTO project_orders(id,access_hash,name,email,locale,service,extra,brief,referral,created,updated) VALUES('abc','private','QA','qa@example.com','fa','custom',0,'scope','inv',1,1)",
    );
    db.exec(
      "INSERT INTO project_chat(order_id,author,nonce,body,created) VALUES('abc','client','n1','test',1)",
    );
    const rows = db
      .prepare(
        "SELECT id,name,message,created_at AS createdAt FROM contact_messages ORDER BY rowid",
      )
      .all();
    assert.deepEqual(
      rows.map(
        (r) => messageCopy(r as Parameters<typeof messageCopy>[0]).title,
      ),
      ["New project request from QA", "Project message from QA"],
    );
    assert.deepEqual(await nextMail(client), {});
    db.exec(
      "INSERT INTO project_chat(order_id,author,nonce,body,created) VALUES('abc','admin','n2','secret-reply',2)",
    );
    db.exec(
      "UPDATE project_orders SET version=2,stage='quote',amount=1000000,note='secret-note'",
    );
    db.exec("UPDATE project_orders SET version=3");
    for (const text of ["پاسخ", "قیمت"]) {
      const mail = await nextMail(client);
      assert.ok("id" in mail);
      assert.equal(mail.to, "qa@example.com");
      assert.ok(mail.subject.includes(text));
      assert.match(mail.body, /fa\/client/);
      assert.doesNotMatch(mail.body, /secret-|1000000|abc/);
      await nextMail(client, mail.id);
    }
    assert.deepEqual(await nextMail(client), {});
    db.exec("UPDATE project_orders SET version=4,note='new info'");
    const msg = await nextMail(client);
    assert.ok("id" in msg);
    assert.deepEqual(await nextMail(client), {});
    db.exec("UPDATE project_mail SET available=1");
    assert.deepEqual(await nextMail(client), msg);
  } finally {
    db.close();
  }
});

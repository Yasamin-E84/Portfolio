import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  createSql,
  transition,
  paylink,
  requestSchema,
  receiptBytes,
} from "../lib/orders";
import { net, estimate, type AdminOrder } from "../lib/enquiry";

test("service estimates, locale and total use server pricing", () => {
  assert.equal(estimate("landing", "fa", false).base, 110000000);
  assert.equal(estimate("landing", "en", true).base, 350);
  assert.equal(net(280, 5), 266);
  assert.throws(() => estimate("unknown", "en", false));
  assert.equal(requestSchema.safeParse({ amount: 1 }).success, false);
});
test("orders issue one notification and only paid deliveries qualify as referrals", () => {
  const db = new DatabaseSync(":memory:");
  for (const f of ["0000_lethal_joystick", "0006_project_requests"])
    db.exec(readFileSync("drizzle/" + f + ".sql", "utf8"));
  function insert(email: string, hash: string, invited = "") {
    return db
      .prepare(createSql)
      .run(
        hash,
        hash,
        "Test",
        email,
        "en",
        "landing",
        0,
        "Example",
        hash,
        invited,
        invited,
        1,
        1,
        invited,
        invited,
        email,
        email,
      ).changes;
  }
  assert.equal(insert("a", "A"), 1);
  assert.equal(insert("a", "A"), 0);
  assert.equal(insert("b", "B", "A"), 0);
  db.exec("UPDATE project_orders SET stage='delivered',payment='paid'");
  assert.equal(insert("a", "C", "A"), 0);
  assert.equal(insert("b", "B", "A"), 1);
  assert.equal(insert("b", "D", "A"), 0);
  assert.equal(
    db.prepare("select discount from project_orders where id='B'").get()
      ?.discount,
    5,
  );
  db.exec("UPDATE project_orders SET payment='checking' where id='B'");
  assert.equal(
    db.prepare("select count(*) as n from contact_messages").get()?.n,
    3,
  );
  db.close();
});
test("private receipts cannot mark themselves paid, payment details are locked while reviewed", () => {
  const old = {
    locale: "fa",
    amount: 200,
    destination: "1111111111111111",
    payment: "due",
  } as AdminOrder;
  const input = {
    id: "",
    amount: 200,
    destination: old.destination,
    version: 1,
    stage: "quote",
    note: "",
    decision: "approve",
  } as const;
  assert.equal(transition(old, input), null);
  assert.equal(transition({ ...old, payment: "checking" }, input), "paid");
  assert.equal(
    transition({ ...old, payment: "checking" }, { ...input, amount: 199 }),
    null,
  );
  assert.equal(
    transition(
      { ...old, payment: "checking" },
      { ...input, decision: "reject" },
    ),
    "retry",
  );
  assert.equal(paylink("https://yekpay.com.example.org/pay"), false);
  assert.equal(paylink("https://pay.yekpay.com/demo"), true);
  assert.equal(receiptBytes("data:image/jpeg;base64,ZmFrZQ=="), null);
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  createSql,
  transition,
  paylink,
  resolveDestination,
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
  for (const f of [
    "0000_lethal_joystick",
    "0006_project_requests",
    "0008_project_scope",
  ])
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
        null,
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
  assert.equal(receiptBytes("data:image/jpeg;base64,ZmFrZQ=="), null);
});

test("international payments only use the configured personal link and keep the original recipient", () => {
  const url = "https://pay.ypaylink.com/personal-link/123/" + "a".repeat(40);
  const old = { locale: "en", payment: "none", destination: "" } as AdminOrder;
  assert.equal(paylink(url), true);
  for (const invalid of [
    url.replace("https:", "http:"),
    url + "?redirect=other",
    url.replace(".com/", ".com.example/"),
    undefined,
  ]) {
    assert.equal(resolveDestination(old, "yekpay", invalid), null);
  }
  assert.equal(resolveDestination(old, url, url), null);
  assert.equal(resolveDestination(old, "", url), "");
  assert.equal(resolveDestination(old, "yekpay", url), url);
  assert.equal(
    resolveDestination(
      { ...old, destination: url },
      "yekpay",
      url.replace("123", "321"),
    ),
    url,
  );
  const quote = {
    id: "",
    version: 1,
    stage: "quote",
    decision: "keep",
    note: "",
    amount: 280,
    destination: url,
  } as const;
  assert.equal(transition(old, quote), "due");
  assert.equal(transition(old, { ...quote, amount: 0 }), null);
  assert.equal(transition({ ...old, locale: "fa" }, quote), null);
});

test("package extras match both currencies, reject invalid combinations and preserve legacy orders", () => {
  assert.deepEqual(
    estimate("landing", "en", 1),
    estimate("landing", "en", true),
  );
  assert.equal(estimate("landing", "en", 15).base, 513);
  assert.equal(estimate("landing", "fa", 15).base, 198500000);
  assert.equal(estimate("edit", "en", 6).base, 123);
  const req = {
    action: "create",
    key: crypto.randomUUID(),
    locale: "fa",
    name: "Test",
    email: "me@example.com",
    service: "edit",
    extra: 7,
    brief: "Test presentation for an event.",
    invited: "",
    website: "",
  };
  assert.ok(requestSchema.safeParse(req).success);
  for (const extra of [8, -1, 100, 1.3])
    assert.equal(requestSchema.safeParse({ ...req, extra }).success, false);
});

test("a custom order requires a valid selection or a written request", () => {
  const draft = {
    action: "create",
    key: crypto.randomUUID(),
    locale: "en",
    name: "Test",
    email: "test@example.com",
    service: "custom",
    brief: "A small site by the end of June.",
    extra: 0,
    invited: "",
    website: "",
  };
  const check = (items: unknown, custom = "") =>
    requestSchema.safeParse({ ...draft, scope: { items, custom } }).success;
  assert.ok(check({}, "A bespoke illustration"));
  assert.ok(check({ "react-home": 1, json: 1 }));
  for (const bad of [
    {},
    { json: 0 },
    { json: -1 },
    { unknown: 1 },
    null,
    { "react-home": 1.5 },
    { amount: 1 },
  ])
    assert.equal(check(bad), false);
  assert.equal(
    requestSchema.safeParse({
      ...draft,
      scope: { items: {}, custom: "A new service" },
      extra: 8,
    }).success,
    false,
  );
});

test("USDT quotes require manual proof and the review locks the amount", () => {
  for (const locale of ["en", "fa"] as const) {
    const old = {
      locale,
      amount: 200,
      usdtCents: 18500,
      destination: "",
      payment: "due",
    } as AdminOrder;
    const quote = {
      id: "",
      version: 1,
      stage: "quote",
      note: "",
      destination: "",
      amount: 200,
      usdtCents: 18500,
      decision: "approve",
    } as const;
    assert.equal(transition(old, quote), null);
    assert.equal(transition(old, { ...quote, decision: "keep" }), "due");
    const review = { ...old, payment: "checking" } as const;
    assert.equal(transition(review, quote), "paid");
    assert.equal(transition(review, { ...quote, usdtCents: 18501 }), null);
    assert.equal(transition(review, { ...quote, decision: "reject" }), "retry");
  }
});

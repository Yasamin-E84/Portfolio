import assert from "node:assert/strict";
import test from "node:test";
import { estimate, services } from "../lib/enquiry";
import {
  presetScope,
  scopeEstimate,
  scopeGroups,
  scopeItems,
  scopeOptions,
  validScope,
} from "../lib/scope";

test("catalog items have unique IDs, bilingual labels and reachable groups", () => {
  assert.equal(new Set(scopeItems.map((o) => o.id)).size, scopeItems.length);
  for (const group of scopeGroups) {
    assert.ok(
      group.en && group.fa && scopeItems.some((o) => o.group === group.id),
    );
  }
  for (const item of scopeItems) {
    assert.ok(item.en && item.fa);
    assert.ok(validScope({ [item.id]: item.max }));
    assert.ok(!validScope({ [item.id]: item.max + 1 }));
  }
});

test("all existing package totals and dates match both currencies with every combination of extras", () => {
  for (const service of services) {
    const scope = presetScope(service.id);
    for (const locale of ["en", "fa"] as const) {
      for (let extra = 0; extra < 16; extra++) {
        const { base, high, days, maxDays } = scopeEstimate(
          scope,
          locale,
          extra,
        );
        assert.deepEqual(
          { base, high, days, maxDays },
          estimate(service.id, locale, extra),
          service.id,
        );
      }
    }
  }
});

test("a customer can remove the form, add video and a standalone section, then start over", () => {
  const scope = presetScope("landing");
  scope.contact = 0;
  scope.section++;
  scope.cut = 1;
  const mixed = scopeEstimate(scope, "en");
  assert.equal(mixed.subtotal, 7 * 35 + 60);
  assert.equal(mixed.days, 6);
  assert.deepEqual(
    mixed.lines.map((line) => line.qty),
    [7, 1],
  );
  assert.equal(presetScope("landing").contact, 1);
  assert.equal(scopeEstimate({ section: 1 }, "fa").days, 1);
});

test("prototypes and single features have independent prices", () => {
  const scope = presetScope("student");
  assert.equal(scopeEstimate(scope, "en").base, 83);
  assert.equal(scopeEstimate(scope, "fa").base, 30_000_000);
  assert.equal(scopeEstimate(scope, "en").days, 3);
  delete scope.json;
  assert.equal(scopeEstimate(scope, "en").base, 65);
  assert.equal(scopeEstimate(presetScope("directory"), "en").base, 54);
  assert.equal(validScope({ help: 1 }), false);
  assert.ok(!scopeOptions(presetScope("check")).some((opt) => opt.web));
});

test("a custom brief without line items or after removal has no implicit fees or timelines", () => {
  for (const scope of [presetScope("custom"), { section: 0 }]) {
    assert.deepEqual(scopeOptions(scope), []);
    assert.deepEqual(scopeEstimate(scope, "en", 15), {
      base: 0,
      high: 0,
      days: 0,
      maxDays: 0,
      web: false,
      subtotal: 0,
      lines: [],
    });
  }
});

test("unknown items, invalid quantities and spoofed price fields are refused", () => {
  for (const input of [
    [],
    null,
    false,
    "",
    new Date(),
    { constructor: 1 },
    { slot: 0 },
    { section: 1, price: 0 },
    { section: "1" },
    { help: -1 },
    { section: NaN },
    { section: 0.5 },
    { section: 11 },
    { contact: 2 },
    JSON.parse('{"__proto__":1}'),
  ]) {
    assert.equal(validScope(input), false);
  }
  assert.throws(() => scopeEstimate({ section: 11 }, "en"), /Invalid scope/);
  assert.throws(() => presetScope("__proto__"), /Unknown scope/);
});

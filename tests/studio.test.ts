import assert from "node:assert/strict";
import test from "node:test";
import { defaultPortfolioConfig } from "../lib/portfolio-config";
import { artworkSubject, motionSubject, studioServices } from "../lib/studio";
import { scopeEstimate, validScope, presetScope } from "../lib/scope";

test("every studio offer opens a nonempty gallery and starts with its own scope", () => {
  const subjects = [
    ...defaultPortfolioConfig.artworks
      .filter((a) => a.visible)
      .map((a) => artworkSubject(a.category)),
    ...defaultPortfolioConfig.motion
      .filter((a) => a.visible)
      .map(motionSubject),
  ];
  for (const service of studioServices) {
    assert.ok(subjects.includes(service.id), service.id);
    assert.deepEqual(presetScope(service.id), { [service.id]: 1 });
  }
  assert.equal(
    motionSubject({ id: "ys-orrery", category: "motion" }),
    "motion",
  );
  assert.equal(
    motionSubject({ id: "new", category: "3d-animation" }),
    "3d-animation",
  );
  assert.equal(artworkSubject("طراحی لوگو"), "logo");
  assert.equal(artworkSubject("3D render"), "3d-render");
});

test("a mixed design order supports multiple stills and both currencies", () => {
  const items = { logo: 1, "3d-render": 2, "3d-animation": 1 };
  assert.ok(validScope(items));
  assert.equal(scopeEstimate(items, "en").subtotal, 535);
  assert.equal(scopeEstimate(items, "fa").subtotal, 190_000_000);
  assert.ok(!validScope({ ...items, logo: 2 }));
});

test("YS Transit is a 2D motion graphic while Orrery is a 3D animation", () => {
  const transit = defaultPortfolioConfig.motion.find(
    (item) => item.id === "ys-transit",
  );
  assert.ok(transit);
  assert.equal(motionSubject(transit), "motion");
  assert.match(transit.note.en, /2D/);
  assert.match(transit.note.fa, /دوبعدی/);
  assert.equal(motionSubject({ id: "ys-orrery" }), "3d-animation");
});

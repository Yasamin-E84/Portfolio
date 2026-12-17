import assert from "node:assert/strict";
import test from "node:test";
import {
  makeChart,
  placePlanetNote,
  sunLayout,
} from "../components/solar-layout";
import { planets, workSubjects } from "../lib/content";
import { studioServices } from "../lib/studio";

test("eight worlds in solar order retain all studio filters", () => {
  const ids = new Set(planets.map((p) => p.id));
  assert.equal(ids.size, 8);
  assert.deepEqual(
    planets.map((p) => p.world),
    [
      "Mercury",
      "Venus",
      "Earth",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
    ],
  );
  assert.ok(ids.has("3d") && !ids.has("seo"));
  for (const { id } of studioServices)
    assert.ok(workSubjects.some((s) => s.id === id));
  for (const p of planets) assert.ok(p.en && p.fa && p.enText && p.faText);
});

test("planet disks, rings and hit targets keep their clearance throughout each orbit", () => {
  for (const [w, h] of [
    [320, 448],
    [360, 448],
    [390, 448],
    [430, 477],
    [569, 570],
    [570, 482],
    [768, 482],
    [1029, 680],
    [1030, 616],
    [1030, 686],
    [1366, 686],
    [1280, 616],
    [1366, 645],
    [1600, 733],
    [1920, 913],
  ]) {
    const chart = makeChart(w, h),
      sun = sunLayout(w, h);
    const still = chart.points(0, true);
    assert.equal(still.length, planets.length);
    assert.deepEqual(still, chart.points(25_000, true));
    for (let index = 0; index < still.length; index++)
      assert.doesNotMatch(chart.path(index), /NaN|Infinity/);
    for (let time = 0; time <= 70_000; time += 200) {
      const positions = chart.points(time);
      const sizes = positions.map(({ radius }, i) =>
        Math.max(
          29,
          radius *
            (planets[i].id === "motion"
              ? 2.12
              : planets[i].world === "Uranus"
                ? 1.55
                : 1.32),
        ),
      );
      positions.forEach(({ x, y }, i) => {
        assert.ok(
          x - sizes[i] > 0 &&
            x + sizes[i] < w &&
            y - sizes[i] > 0 &&
            y + sizes[i] < h,
          `${w} edge ${i}`,
        );
        assert.ok(
          Math.hypot(x - sun.x, y - sun.y) > sun.radius * 1.4 + sizes[i],
          `${w} sun ${i}`,
        );
        for (let j = 0; j < i; j++)
          assert.ok(
            Math.hypot(x - positions[j].x, y - positions[j].y) >
              sizes[i] + sizes[j] + 4,
            `${w} planets ${i} and ${j}`,
          );
      });
    }
  }
});

test("the taped note moves with the selection and leaves the planets accessible", () => {
  for (const [width, height] of [
    [1030, 686],
    [1366, 686],
    [1600, 733],
    [1920, 913],
  ]) {
    const points = makeChart(width, height).points(0, true);
    const labels = points.map(() => ({ width: 110, height: 39 }));
    const w = Math.min(354, Math.max(340, width * 0.31)),
      h = 269;
    const positions = new Set<number>();
    for (let i = 0; i < points.length; i++) {
      const { x, y } = placePlanetNote(
        { points, width, height },
        i,
        w,
        h,
        labels,
      );
      positions.add(x);
      assert.ok(x > 0 && y > 0 && x + w < width && y + h < height);
      for (const [index, p] of points.entries()) {
        const rx = Math.max(55, p.radius * (index === 5 ? 2.14 : 1.25));
        assert.ok(
          x + w < p.x - rx ||
            x > p.x + rx ||
            y + h < p.y - p.radius - 8 ||
            y > p.y + p.radius + 49,
          `${width} note ${i} near ${index}`,
        );
      }
    }
    assert.ok(positions.size > 2);
  }
});

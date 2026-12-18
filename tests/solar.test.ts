import assert from "node:assert/strict";
import test from "node:test";
import { makeChart, sunLayout } from "../components/solar-layout";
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
        if (i > 0)
          assert.ok(
            Math.hypot(x - sun.x, y - sun.y) >
              Math.hypot(
                positions[i - 1].x - sun.x,
                positions[i - 1].y - sun.y,
              ),
            "orbits must stay in solar order",
          );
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
    const chart = makeChart(width, height);
    const points = chart.points(0, true);
    const labels = points.map(() => ({ width: 110, height: 39 }));
    const w = Math.min(354, Math.max(340, width * 0.31)),
      h = 269;
    const positions = new Set<number>();
    for (let i = 0; i < points.length; i++) {
      const { x, y, angles } = chart.arrange(
        i,
        { width: w, height: h },
        labels,
      );
      const arranged = chart.points(0, true, angles);
      positions.add(x);
      assert.ok(x > 0 && y > 0 && x + w < width && y + h < height);
      for (const [index, p] of arranged.entries()) {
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

test("changing cards keeps each world on its own track, including mid-transition", () => {
  for (const [width, height] of [
    [1030, 686],
    [1280, 686],
    [1366, 686],
    [1600, 733],
    [1920, 913],
  ]) {
    const chart = makeChart(width, height),
      sun = sunLayout(width, height);
    const labels = [90, 87, 87, 93, 105, 154, 119, 89].map((width) => ({
      width,
      height: 43,
    }));
    const plans = [
      chart.angles,
      ...[271, 251, 235, 227, 235, 241, 245, 222, 265].map((h, i) => {
        const plan = chart.arrange(
          i % 8,
          { width: Math.min(354, Math.max(340, width * 0.31)), height: h },
          labels,
          i === 8,
        );
        assert.ok(!plan.dock);
        return plan.angles;
      }),
    ];
    const distance = ({ x, y }: { x: number; y: number }) =>
      Math.hypot(x - sun.x, y - sun.y);
    const reference = chart.points(0, true).map(distance);
    for (const start of plans)
      for (const end of plans) {
        for (const mix of [0, 0.25, 0.5, 0.75, 1]) {
          const points = chart.points(
            0,
            true,
            start.map((a, i) => a + (end[i] - a) * mix),
          );
          points.forEach((p, i) => {
            assert.ok(Math.abs(distance(p) - reference[i]) < 0.001);
            for (const q of points.slice(i + 1)) {
              assert.ok(
                Math.hypot(p.x - q.x, p.y - q.y) > p.radius + q.radius + 5,
              );
            }
          });
        }
      }
  }
});

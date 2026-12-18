import assert from "node:assert/strict";
import test from "node:test";
import {
  makeChart,
  eccentricAnomaly,
  mobileLeader,
  sunLayout,
  periods,
  placeNote,
  type Placement,
  leader,
  captions,
} from "../components/solar-layout";
import { planets, workSubjects } from "../lib/content";
import { studioServices } from "../lib/studio";

test("eight worlds in solar order retain all studio filters", () => {
  const ids = new Set<string>(planets.map((p) => p.id));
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

test("Kepler solver handles Mercury's eccentricity and near-circular Venus", () => {
  for (const e of [0.20563593, 0.00677672])
    for (let m = -7; m <= 7; m += 0.13) {
      const E = eccentricAnomaly(m, e);
      assert.ok(Math.abs(E - e * Math.sin(E) - m) < 1e-10);
    }
});
test("ordered orbits ease back inside the visible arc and respect reduced motion", () => {
  const chart = makeChart(1280, 640);
  const atRest = chart.points(0);
  assert.deepEqual(chart.points(86000, true), atRest);
  let previousAxis = 0;
  periods.forEach((period, i) => {
    // Invert the rendered SVG transform. Each centre must land on its unit circle.
    const [a, b, c, d, tx, ty] = chart
      .path(i)
      .slice(7, -1)
      .split(" ")
      .map(Number);
    const det = a * d - b * c;
    const axis = tx + Math.hypot(a, c);
    assert.ok(axis > previousAxis && period > (periods[i - 1] ?? 0));
    previousAxis = axis;
    const start = atRest[i];
    let last = start,
      travel = 0;
    for (let t = 100; t <= period; t += 100) {
      const p = chart.points(t)[i];
      const step = Math.hypot(p.x - last.x, p.y - last.y);
      assert.ok(step < 1, "no sudden movement");
      const x = p.x - tx,
        y = p.y - ty;
      assert.ok(
        Math.abs(Math.hypot((d * x - c * y) / det, (a * y - b * x) / det) - 1) <
          1e-9,
      );
      travel += step;
      last = p;
    }
    assert.ok(
      travel > 100 && Math.hypot(last.x - start.x, last.y - start.y) < 0.001,
    );
  });
});
test("floating paper follows every planet while leaving all eight visible", () => {
  for (const [width, height] of [
    [320, 385],
    [375, 385],
    [570, 395],
    [900, 395],
    [320, 560],
    [390, 560],
    [569, 560],
    [570, 560],
    [768, 586],
    [601, 560],
    [900, 560],
    [901, 586],
    [1030, 556],
    [1151, 556],
    [920, 620],
    [716, 580],
    [999, 645],
    [1440, 580],
    [1500, 915],
  ]) {
    const chart = makeChart(width, height),
      sun = sunLayout(width, height);
    const labels = planets.map(() => ({
      width: width < 570 ? 77 : 122,
      height: 34,
    }));
    let previous: number[] = [];
    let prior: Placement | undefined;
    for (let time = 0; time <= periods[7]; time += 300) {
      const points = chart.points(time);
      const active = Math.floor(time / 5000) % 8;
      const frame = { width, height, points };
      const mobile = width <= 900;
      const size =
        width <= 1150
          ? { width: 210, height: 168 }
          : { width: Math.min(264, Math.max(223, width * 0.19)), height: 178 };
      const note = mobile
        ? undefined
        : (placeNote(frame, active, size, prior) ??
          placeNote(frame, active, { width: 158, height: 80 }, prior));
      prior = note;
      const arrow = mobile
        ? mobileLeader(frame, active, Math.min(width - 36, 380))
        : undefined;
      if (arrow) {
        assert.ok(arrow.curve.length === 28 && !arrow.path.includes("NaN"));
        const tip = arrow.curve[27],
          p = points[active];
        assert.ok(Math.hypot(tip.x - p.x, tip.y - p.y) > p.radius);
      } else {
        assert.ok(note, "paper at " + width + " " + time);
        assert.ok(
          note.x >= note.w &&
            note.x + note.w < width &&
            note.y >= note.h &&
            note.y + note.h < height,
        );
        assert.ok(!leader(points[active], note).includes("NaN"));
      }
      const positions = captions(
        frame,
        labels,
        active,
        previous,
        note,
        arrow?.curve,
      );
      previous = positions.map((p) => p.side);

      const visibleLabels: { x: number; y: number }[] = [];
      const radii = points.map(
        (p, i) => p.radius * (i === 5 ? 2.12 : i === 6 ? 1.44 : 1.16),
      );
      points.forEach(({ x, y }, i) => {
        const r = radii[i];
        const halfHeight =
          points[i].radius * (i === 5 || i === 6 ? 1.45 : 1.16);
        if (note)
          assert.ok(
            Math.abs(x - note.x) > note.w + points[i].radius ||
              Math.abs(y - note.y) > note.h + points[i].radius,
          );
        assert.ok(
          r > 0 &&
            y >= halfHeight &&
            width - x >= r &&
            height - y >= halfHeight,
          `edge ${width} × ${height} planet ${i} at ${time}`,
        );
        assert.ok(x > r && Math.hypot(x - sun.x, y - sun.y) > sun.radius + r);
        for (let j = 0; j < i; j++)
          assert.ok(
            Math.hypot(points[j].x - x, points[j].y - y) > r + radii[j],
          );
        const pos = positions[i];
        if (pos.side !== -1) {
          for (const sample of arrow?.curve ?? [])
            assert.ok(
              Math.abs(x + pos.x - sample.x) > labels[i].width / 2 ||
                Math.abs(y + pos.y - sample.y) > labels[i].height / 2,
            );
          if (note)
            assert.ok(
              Math.abs(x + pos.x - note.x) >= note.w + labels[i].width / 2 ||
                Math.abs(y + pos.y - note.y) >= note.h + labels[i].height / 2,
            );
          for (const label of visibleLabels)
            assert.ok(
              Math.abs(x + pos.x - label.x) >= labels[i].width ||
                Math.abs(y + pos.y - label.y) >= labels[i].height,
            );
          visibleLabels.push({ x: x + pos.x, y: y + pos.y });
          assert.ok(
            Math.abs(x + pos.x - width / 2) + labels[i].width / 2 <= width / 2,
          );
          assert.ok(
            Math.abs(y + pos.y - height / 2) + labels[i].height / 2 <=
              height / 2,
          );
        }
      });
      assert.deepEqual(chart.points(time), points);
    }
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  makeChart,
  sunLayout,
  periods,
  captions,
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

test("each planet completes a continuous revolution, inner planets first", () => {
  const chart = makeChart(980, 610),
    sun = sunLayout(980, 610);
  const atRest = chart.points(0);
  assert.deepEqual(chart.points(86000, true), atRest);
  assert.ok(sun.x < 0 && sun.x + sun.radius > 0);
  let previousAxis = 0;
  periods.forEach((period, i) => {
    assert.ok(period > (periods[i - 1] ?? 0));
    const axis = Number(chart.path(i).split("A")[1].split(" ")[0]);
    assert.ok(axis > previousAxis);
    previousAxis = axis;
    const bearing = (time: number) => {
      const p = chart.points(time)[i];
      return Math.atan2(p.y - sun.y, p.x - sun.x);
    };
    assert.equal(atRest[i].opacity, 1);
    let behind = false;
    let total = 0,
      last = bearing(0);
    for (let j = 1; j <= 1024; j++) {
      if (chart.points((period * j) / 1024)[i].opacity === 0) behind = true;
      const next = bearing((period * j) / 1024);
      const delta = Math.atan2(Math.sin(next - last), Math.cos(next - last));
      assert.ok(delta < 0 && delta > -0.25);
      total += delta;
      last = next;
    }
    assert.ok(behind);
    assert.equal(chart.points(period)[i].opacity, 1);
    assert.ok(Math.abs(total + 2 * Math.PI) < 1e-8);
  });
});

test("only the solar limb and left edge hide worlds, independent of the selected note", () => {
  for (const [width, height] of [
    [320, 470],
    [390, 470],
    [569, 470],
    [570, 470],
    [768, 553],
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
    for (let time = 0; time <= periods[7]; time += 300) {
      const points = chart.points(time);
      const active = Math.floor(time / 5000) % 8;
      const positions = captions(
        { points, width, height },
        labels,
        active,
        previous,
      );
      previous = positions.map((p) => p.side);
      if (!time) assert.ok(points.every((p) => p.opacity === 1));
      const visibleLabels: { x: number; y: number }[] = [];
      const radii = points.map(
        (p, i) => p.radius * (i === 5 ? 2.12 : i === 6 ? 1.44 : 1.16),
      );
      points.forEach(({ x, y }, i) => {
        const r = radii[i];
        const halfHeight =
          points[i].radius * (i === 5 || i === 6 ? 1.45 : 1.16);
        if (points[i].opacity <= 0.6) assert.equal(previous[i], -1);
        assert.ok(
          r > 0 &&
            y >= halfHeight &&
            width - x >= r &&
            height - y >= halfHeight,
          `edge ${width} × ${height} planet ${i} at ${time}`,
        );
        if (points[i].opacity > 0)
          assert.ok(x > 0 && Math.hypot(x - sun.x, y - sun.y) > sun.radius);
        for (let j = 0; j < i; j++)
          assert.ok(
            Math.hypot(points[j].x - x, points[j].y - y) > r + radii[j],
          );
        const pos = positions[i];
        if (pos.side !== -1) {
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

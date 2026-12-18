export type SolarPoint = {
  x: number;
  y: number;
  radius: number;
  opacity: number;
};
export type SolarFrame = {
  points: SolarPoint[];
  width: number;
  height: number;
};
type Size = { width: number; height: number };
const tau = Math.PI * 2;
// Initial phases in degrees. The projected aphelia increase in solar order.
// Spacing and time are compressed so one tour fits on a portfolio page.
const start = [32, -43, 60, -4, 88, -69, 44, -20];
const sizes = [19, 27, 32, 23, 42, 33, 29, 28];
const axes = [0.263, 0.358, 0.458, 0.552, 0.656, 0.77, 0.867, 0.94];
const eccentricity = 0.65;
export const periods = axes.map(
  (a) => 44000 * Math.pow((a + 0.15) / (axes[0] + 0.15), 1.5),
);

export function sunLayout(width: number, height: number) {
  if (width < 570) {
    const radius = Math.min(width * 0.293, height * 0.298);
    return { x: -radius * 0.67, y: height * 0.43, radius };
  }
  const radius = Math.min(height * 0.43, width * 0.326, 300);
  return { x: -radius * 0.52, y: height * 0.47, radius };
}
export function makeChart(width: number, height: number) {
  const sun = sunLayout(width, height);
  const mobile = width < 570;
  const scale = Math.min(1.35, width / 894, height / 624);
  const tilt = -Math.min(0.044, (0.032 * height) / width);
  const cos = Math.cos(tilt),
    sin = Math.sin(tilt);
  const outer = width * axes[7] - sun.x;
  const tracks = axes.map((a, i) => {
    const distance = width * a - sun.x;
    const rx = distance / (1 + eccentricity);
    const ry =
      height * (mobile ? 0.358 : 0.386) * Math.pow(distance / outer, 0.39);
    const phase = (start[i] * Math.PI) / 180;
    return { rx, ry, phase, period: periods[i], size: sizes[i] * scale };
  });
  function project(i: number, angle: number) {
    const t = tracks[i];
    const u = t.rx * (Math.cos(angle) + eccentricity),
      v = t.ry * Math.sin(angle);
    const x = sun.x + cos * u - sin * v,
      y = sun.y + sin * u + cos * v;
    const clearance = Math.min(x, Math.hypot(u, v) - sun.radius * 1.065);
    const fade = Math.min(1, Math.max(0, clearance / (t.size * 1.32)));
    return { x, y, radius: t.size, opacity: fade * fade * (3 - 2 * fade) };
  }
  function points(time: number, reduced = false) {
    const bodies = tracks.map((t, i) => {
      const mean =
        t.phase - (reduced ? 0 : ((time % t.period) / t.period) * tau);
      // Start at aphelion on the right, with quicker motion near perihelion.
      let angle = mean;
      for (let j = 0; j < 5; j++)
        angle -=
          (angle + eccentricity * Math.sin(angle) - mean) /
          (1 + eccentricity * Math.cos(angle));
      return project(i, angle);
    });
    // At conjunctions foreshorten the symbols, never displace their centres.
    const factors = bodies.map(() => 1);
    const extent = (i: number) =>
      tracks[i].size * (i === 5 ? 2.12 : i === 6 ? 1.44 : 1.16);
    bodies.forEach((p, i) => {
      for (let j = 0; j < i; j++) {
        const q = bodies[j];
        const clearance = Math.hypot(p.x - q.x, p.y - q.y);
        const ratio = clearance / (extent(i) + extent(j) + 4 * scale);
        factors[i] = Math.min(factors[i], ratio);
        factors[j] = Math.min(factors[j], ratio);
      }
    });
    return bodies.map((p, i) => ({ ...p, radius: p.radius * factors[i] }));
  }
  function path(i: number) {
    const t = tracks[i],
      p = project(i, 0),
      q = project(i, Math.PI);
    const arc = `A${t.rx} ${t.ry} ${(Math.atan2(sin, cos) * 180) / Math.PI} 0 1`;
    return `M${p.x} ${p.y}${arc} ${q.x} ${q.y}${arc} ${p.x} ${p.y}Z`;
  }
  return { path, points };
}

// Labels may change sides as their planet passes a neighbour. Prefer the
// previous side to prevent flickering. Only the captions participate here.
const directions = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];
export function captions(
  frame: SolarFrame,
  labels: Size[],
  active: number,
  previous: number[],
) {
  const { width, height, points } = frame;
  const sun = sunLayout(width, height);
  const occupied = [
    ...points.map(({ x, y, radius: r }, i) => ({
      x,
      y,
      w: r * (i === 5 ? 2.05 : i === 2 || i === 4 ? 1.48 : 1.18) + 4,
      h: r * (i === 6 ? 1.45 : 1.18) + 5,
    })),
    { x: sun.x, y: sun.y, w: sun.radius * 1.14, h: sun.radius * 1.14 },
  ];
  const result = points.map(() => ({ x: 0, y: 0, side: -1 }));
  const order = [
    active,
    ...points.map((_, i) => i).filter((i) => i !== active),
  ];
  for (const i of order) {
    if (points[i].opacity <= 0.6) continue;
    const p = occupied[i],
      w = labels[i].width / 2,
      h = labels[i].height / 2;
    let best = Infinity;
    for (let j = 0; j < directions.length; j++) {
      const [a, b] = directions[j];
      const x = p.x + a * (p.w + w + 3),
        y = p.y + b * (p.h + h + 2);
      if (x - w < 2 || x + w > width - 2 || y - h < 2 || y + h > height - 2)
        continue;
      let cost = j + (previous[i] === j ? -12 : 0);
      if (cost >= best) continue;
      for (let k = 0; k < occupied.length; k++) {
        if (k === i || points[k]?.opacity === 0) continue;
        const other = occupied[k];
        const dx = w + other.w + 3 - Math.abs(x - other.x),
          dy = h + other.h + 2 - Math.abs(y - other.y);
        if (dx > 0 && dy > 0) {
          cost = Infinity;
          break;
        }
      }
      if (cost < best) {
        best = cost;
        result[i] = { x: x - p.x, y: y - p.y, side: j };
      }
    }
    const pos = result[i];
    if (pos.side !== -1)
      occupied.push({ x: p.x + pos.x, y: p.y + pos.y, w, h });
  }
  return result;
}

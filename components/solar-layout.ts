export type SolarPoint = { x: number; y: number; radius: number };
export type SolarFrame = {
  points: SolarPoint[];
  width: number;
  height: number;
};
type Size = { width: number; height: number };
const tau = Math.PI * 2;
const start = [155, -69, 8, -146, 104, -32, 45, -111];
const sizes = [16, 23, 26, 19, 36, 28, 24, 23];
// Relative axes for the illustrated model. The same projection and focus
// are used for every path so the eight orbits can never cross.
const axes = [0.39, 0.46, 0.535, 0.615, 0.71, 0.825, 0.918, 1];
const eccentricity = 0.035;
export const periods = axes.map((a) => 38000 * Math.pow(a / axes[0], 1.5));

function geometry(width: number, height: number) {
  const short = Math.min(width, height);
  const mobile = width < 570;
  const scale = Math.min(1.35, short / 640);
  const x = width / 2,
    y = height / 2;
  const rx = width / 2 - Math.max(26, scale * 53);
  const ry = height / 2 - Math.max(30, scale * 55);
  const tilt = mobile ? 0.09 : -Math.min(0.115, (0.21 * ry) / rx);
  const cos = Math.cos(tilt),
    sin = Math.sin(tilt);
  return {
    x: x + eccentricity * rx * cos,
    y: y + eccentricity * rx * sin,
    rx,
    ry,
    scale,
    cos,
    sin,
  };
}
export function sunLayout(width: number, height: number) {
  const { x, y, rx, ry, scale } = geometry(width, height);
  return { x, y, radius: Math.min(83 * scale, Math.min(rx, ry) * 0.265) };
}
export function makeChart(width: number, height: number) {
  const { x, y, rx, ry, scale, cos, sin } = geometry(width, height);
  const tracks = axes.map((a, i) => ({
    a,
    phase: (start[i] * Math.PI) / 180,
    period: periods[i],
    size: sizes[i] * scale,
  }));
  function project(i: number, angle: number) {
    const t = tracks[i];
    const u = rx * t.a * (Math.cos(angle) - eccentricity);
    const v = ry * t.a * Math.sin(angle);
    return {
      x: x + cos * u - sin * v,
      y: y + sin * u + cos * v,
      radius: t.size,
    };
  }
  function points(time: number, reduced = false) {
    const bodies = tracks.map((t, i) => {
      const mean =
        t.phase - (reduced ? 0 : ((time % t.period) / t.period) * tau);
      // Solve Kepler's equation, with a lightly eccentric orbit and the Sun at one focus.
      let angle = mean;
      for (let j = 0; j < 3; j++)
        angle -=
          (angle - eccentricity * Math.sin(angle) - mean) /
          (1 - eccentricity * Math.cos(angle));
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
    const arc = `A${rx * t.a} ${ry * t.a} ${(Math.atan2(sin, cos) * 180) / Math.PI} 0 1`;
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
        if (k === i) continue;
        const other = occupied[k];
        const dx = w + other.w + 3 - Math.abs(x - other.x),
          dy = h + other.h + 2 - Math.abs(y - other.y);
        if (dx > 0 && dy > 0) cost += 100 + dx * dy;
      }
      if (cost < best) {
        best = cost;
        result[i] = { x: x - p.x, y: y - p.y, side: j };
      }
    }
    const pos = result[i];
    if (best >= 100 && i !== active) pos.side = -1;
    if (pos.side !== -1)
      occupied.push({ x: p.x + pos.x, y: p.y + pos.y, w, h });
  }
  return result;
}

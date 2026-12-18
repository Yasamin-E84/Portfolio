export type SolarPoint = {
  x: number;
  y: number;
  radius: number;
};
export type SolarFrame = {
  points: SolarPoint[];
  width: number;
  height: number;
};
type Size = { width: number; height: number };
const tau = Math.PI * 2;
// Angles on the visible arcs, in solar order. Keep the Sun at the left
// and the entire system in reach even when the page stays open.
const bearings = [5, -52, 43, -7, 62, -57, 23, -23];
const swings = [19, 11, 11, 14, 9, 10, 10, 12];
const phases = [0, 0.35, -0.3, 0.5, 0.25, -0.4, 0.2, -0.6];
const sizes = [19, 27, 32, 23, 42, 33, 29, 28];
const axes = [0.263, 0.358, 0.458, 0.552, 0.656, 0.77, 0.867, 0.94];
const eccentricity = 0.65;
export const periods = [
  72000, 83000, 95000, 109000, 124000, 139000, 155000, 172000,
];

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
    const phase = (bearings[i] * Math.PI) / 180;
    return { rx, ry, phase, period: periods[i], size: sizes[i] * scale };
  });
  function project(i: number, angle: number) {
    const t = tracks[i];
    const u = t.rx * (Math.cos(angle) + eccentricity),
      v = t.ry * Math.sin(angle);
    const x = sun.x + cos * u - sin * v,
      y = sun.y + sin * u + cos * v;
    return { x, y, radius: t.size };
  }
  function points(time: number, reduced = false) {
    const bodies = tracks.map((t, i) => {
      // Ease around each turning point, without wrapping behind the Sun.
      const cycle = reduced ? 0 : ((time % t.period) * tau) / t.period;
      return project(
        i,
        t.phase - (Math.sin(cycle + phases[i]) * swings[i] * Math.PI) / 180,
      );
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

type Box = { x: number; y: number; w: number; h: number };
export type Placement = Box & { index: number; dx: number; dy: number };
const clamp = (a: number, min: number, max: number) =>
  Math.max(min, Math.min(max, a));

// A note can stay attached to the same point on its orbit until a planet
// enters its margin. In that case slide it to the nearest free edge.
export function placeNote(
  frame: SolarFrame,
  index: number,
  size: Size,
  last?: Placement,
): Placement | undefined {
  const { width, height, points } = frame;
  const w = size.width / 2,
    h = size.height / 2;
  const tight = width < 1000;
  const p = points[index],
    sun = sunLayout(width, height);
  const left = w + 8,
    right = width - w - 8,
    top = h + 18,
    bottom = height - h - 8;
  if (left > right || top > bottom) return;
  const boxes = points.map(({ x, y, radius: r }, i) => ({
    x,
    y,
    w:
      w +
      r * (i === 5 ? 2.12 : i === 2 || i === 4 ? 1.5 : 1.2) +
      (tight ? 7 : 10),
    h: h + r * (i === 6 || i === 5 ? 1.46 : 1.22) + (tight ? 10 : 15),
  }));
  const clear = (x: number, y: number) =>
    !boxes.some(
      (b) => Math.abs(x - b.x) < b.w - 0.01 && Math.abs(y - b.y) < b.h - 0.01,
    ) &&
    Math.hypot(
      Math.max(0, x - w - sun.x),
      Math.max(0, Math.abs(y - sun.y) - h),
    ) >
      sun.radius * 1.04;
  const tracking = last?.index === index && last.w === w && last.h === h;
  const targetX = tracking ? p.x + last.dx : p.x;
  const targetY = tracking ? p.y + last.dy : p.y;
  const make = (x: number, y: number) => ({
    x,
    y,
    w,
    h,
    index,
    dx: x - p.x,
    dy: y - p.y,
  });
  const cx = clamp(targetX, left, right),
    cy = clamp(targetY, top, bottom);
  if (tracking && clear(cx, cy)) return { ...last, x: cx, y: cy };
  // An empty rectangle's nearest centre is either on a free projection
  // of the planet or on a boundary of an expanded obstacle.
  const xs = [left, right, cx, p.x, sun.x + sun.radius * 1.05 + w];
  const ys = [top, bottom, cy, p.y];
  boxes.forEach((b) => {
    xs.push(b.x - b.w, b.x + b.w);
    ys.push(b.y - b.h, b.y + b.h);
  });
  xs.push(p.x + boxes[index].w + 32, p.x - boxes[index].w - 32);
  ys.push(p.y + boxes[index].h + 28, p.y - boxes[index].h - 28);
  let best = Infinity,
    result: Placement | undefined;
  for (const x of xs) {
    if (x < left || x > right) continue;
    for (const y of ys) {
      if (y < top || y > bottom || !clear(x, y)) continue;
      const gap =
        Math.hypot(
          Math.max(0, Math.abs(x - p.x) - w),
          Math.max(0, Math.abs(y - p.y) - h),
        ) - p.radius;
      const cost =
        Math.abs(gap - 43) +
        0.17 * Math.abs(x - p.x) +
        0.28 * Math.abs(y - p.y) +
        (tracking ? Math.hypot(x - cx, y - cy) * 2 : 0);
      if (cost < best) {
        best = cost;
        result = make(x, y);
      }
    }
  }
  return result;
}
export function leader(p: SolarPoint, n: Placement) {
  const x = clamp(p.x, n.x - n.w + 12, n.x + n.w - 12),
    y = clamp(p.y, n.y - n.h + 12, n.y + n.h - 12);
  const dx = x - p.x,
    dy = y - p.y;
  const start = (p.radius + 7) / Math.hypot(dx, dy);
  const sx = p.x + dx * start,
    sy = p.y + dy * start;
  return (
    "M" +
    sx +
    "," +
    sy +
    " Q" +
    ((sx + x) / 2 + 11) +
    "," +
    ((sy + y) / 2 - 10) +
    " " +
    x +
    "," +
    y
  );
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
  note?: Box,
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
  if (note) occupied.push(note);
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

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
const rad = Math.PI / 180;
// JPL Table 1, J2000: semimajor axis (au), eccentricity, inclination,
// longitude of perihelion and longitude of ascending node (degrees).
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
const elements = [
  [0.38709927, 0.20563593, 7.00497902, 77.45779628, 48.33076593],
  [0.72333566, 0.00677672, 3.39467605, 131.60246718, 76.67984255],
  [1.00000261, 0.01671123, -0.00001531, 102.93768193, 0],
  [1.52371034, 0.0933941, 1.84969142, -23.94362959, 49.55953891],
  [5.202887, 0.04838624, 1.30439695, 14.72847983, 100.47390909],
  [9.53667594, 0.05386179, 2.48599187, 92.59887831, 113.66242448],
  [19.18916464, 0.04725744, 0.77263783, 170.9542763, 74.01692503],
  [30.06992276, 0.00859048, 1.77004347, 44.96476227, 131.78422574],
];
// The paths use a common view of the ecliptic. Space the tracks for the
// artwork and compress the 684:1 period range into a readable tour.
export const periods = elements.map(
  ([a]) =>
    Math.round((80000 + 22000 * Math.log(a / elements[0][0])) / 100) * 100,
);
const sizes = [19, 27, 32, 23, 42, 33, 29, 28];
const axes = [0.263, 0.372, 0.458, 0.552, 0.656, 0.77, 0.867, 0.94];
const bearings = [-6, 36, -38, 11, -43, 44, -19, 20];
const swings = [19, 8, 10, 9, 7, 7, 8, 7];
const phases = [0, 0.35, -0.3, 0.5, 0.25, -0.4, 0.2, -0.6];
const view = -82;
export function eccentricAnomaly(mean: number, e: number) {
  let angle = mean;
  for (let n = 0; n < 4; n++)
    angle -= (angle - e * Math.sin(angle) - mean) / (1 - e * Math.cos(angle));
  return angle;
}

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
  const outer = width * axes[7] - sun.x;
  // Foreshorten the displayed sheet to the viewport after projecting from
  // 15 degrees off the ecliptic pole, keeping the axes equal for every world.
  const vertical = (height * (mobile ? 0.44 : 0.432)) / outer;
  const tracks = elements.map(([, e, inclination, perihelion, node], i) => {
    const omega = (perihelion - node) * rad,
      incl = inclination * rad,
      nodeAngle = (node - view) * rad;
    // Rotate the perifocal basis into the ecliptic and project it onto the chart.
    function vector(theta: number) {
      const x = Math.cos(theta),
        y = Math.sin(theta) * Math.cos(incl),
        z = Math.sin(theta) * Math.sin(incl);
      return {
        x: x * Math.cos(nodeAngle) - y * Math.sin(nodeAngle),
        y:
          -(
            x * Math.sin(nodeAngle) +
            y * Math.cos(nodeAngle) +
            z * Math.tan(15 * rad)
          ) * vertical,
      };
    }
    const u = vector(omega),
      v = vector(omega + Math.PI / 2),
      b = Math.sqrt(1 - e * e);
    const a = (width * axes[i] - sun.x) / (Math.hypot(u.x, b * v.x) - e * u.x);
    // Pick an opening longitude on the visible side, not a calendar date.
    const f = (bearings[i] - perihelion + view) * rad;
    const E = Math.atan2(b * Math.sin(f), e + Math.cos(f));
    return {
      e,
      u,
      v,
      b,
      a,
      mean: E - e * Math.sin(E),
      period: periods[i],
      size: sizes[i] * scale,
    };
  });
  function project(i: number, angle: number) {
    const t = tracks[i],
      x = t.a * (Math.cos(angle) - t.e),
      y = t.a * t.b * Math.sin(angle);
    return {
      x: sun.x + x * t.u.x + y * t.v.x,
      y: sun.y + x * t.u.y + y * t.v.y,
      radius: t.size,
    };
  }
  function points(time: number, reduced = false) {
    const bodies = tracks.map((t, i) => {
      // Only the viewing interval reverses. Solve Kepler's equation within
      // that interval so positions and the drawn ellipse always agree.
      const cycle = reduced ? 0 : ((time % t.period) * tau) / t.period;
      const mean = t.mean + Math.sin(cycle + phases[i]) * swings[i] * rad;
      return project(i, eccentricAnomaly(mean, t.e));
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
    // An affine image of the unit circle is the exact projected orbit.
    const t = tracks[i];
    return `matrix(${t.a * t.u.x} ${t.a * t.u.y} ${t.a * t.b * t.v.x} ${t.a * t.b * t.v.y} ${sun.x - t.a * t.e * t.u.x} ${sun.y - t.a * t.e * t.u.y})`;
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
// Run a pencil arrow from the top of the mobile note. Sample the curve
// against the planet silhouettes, then reserve its trace for the labels.
export function mobileLeader(
  frame: SolarFrame,
  index: number,
  cardWidth: number,
  previous?: number,
) {
  const { points, width, height } = frame;
  const p = points[index];
  const obstacles = points.map((q, i) => ({
    x: q.x,
    y: q.y,
    w: q.radius * (i === 5 ? 2.12 : 1.26) + 4,
    h: q.radius * 1.35 + 4,
  }));

  const edge = (width - cardWidth) / 2 + 18;
  let best = Infinity,
    route = 0,
    path = "";
  let curve: Box[] = [];
  const offsets = [0, -52, 52, -104, 104, -160, 160];
  for (let i = 0; i < offsets.length; i++) {
    const offset = offsets[i],
      x = clamp(p.x + offset, edge, width - edge),
      y = height + 14;
    const bend = offset === 0 ? (p.x > width / 2 ? -24 : 24) : offset * 0.82;
    const mx = clamp(p.x + bend, 12, width - 12),
      my = p.y + (y - p.y) * 0.46;
    const theta = Math.atan2(my - p.y, mx - p.x);
    const dx = Math.cos(theta),
      dy = Math.sin(theta);
    const r = p.radius * (index === 5 ? 1.56 : index === 6 ? 1.5 : 1.1) + 8;
    const ex = p.x + dx * r,
      ey = p.y + dy * r;
    let score = Math.abs(offset) * 0.12 + (previous === i ? -16 : 0);
    if (score >= best) continue;
    const samples: Box[] = [];
    for (let j = 1; j <= 28 && score < best; j++) {
      const t = j / 28,
        a = 1 - t;
      const px = a * a * x + 2 * a * t * mx + t * t * ex,
        py = a * a * y + 2 * a * t * my + t * t * ey;
      samples.push({ x: px, y: py, w: 4, h: 6 });
      for (let k = 0; k < obstacles.length; k++) {
        if (k === index) continue;
        const b = obstacles[k];
        if (Math.abs(b.x - px) < b.w && Math.abs(b.y - py) < b.h) score += 150;
      }
    }
    if (score >= best) continue;
    best = score;
    route = i;
    curve = samples;
    path = `M${x},${y} Q${mx},${my} ${ex},${ey} m${dx * 10 - dy * 4},${dy * 10 + dx * 4} L${ex},${ey} l${dx * 8 + dy * 5},${dy * 8 - dx * 5}`;
  }
  return { route, path, curve };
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
  arrow?: Box[],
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
  if (arrow) occupied.push(...arrow);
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
        const dx = w + other.w + (width < 400 ? 3 : 6) - Math.abs(x - other.x),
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

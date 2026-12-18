export type SolarPoint = { x: number; y: number; radius: number };
export type SolarFrame = {
  points: SolarPoint[];
  width: number;
  height: number;
  moving?: boolean;
};

// Phone and tablet labels need staggered rows. The tracks are measured from
// the Sun, so even in portrait mode the orbits stay in solar-system order.
const narrow = [
  [17, 14],
  [20, 74],
  [37, 43],
  [49, 12],
  [53, 77],
  [74, 48],
  [81, 15],
  [84, 74],
];
const medium = [
  [19, 14],
  [24, 78],
  [37, 48],
  [41, 15],
  [61, 15],
  [70, 49],
  [79, 79],
  [89, 17],
];
const reach = [0.278, 0.363, 0.45, 0.544, 0.64, 0.743, 0.834, 0.923];
const rest = [0.439, 0.184, 0.706, 0.39, 0.65, 0.158, 0.409, 0.735];
const radii = [30, 41, 50, 34, 61, 48, 41, 40];

export function sunLayout(width: number, height: number) {
  if (width < 570) {
    const radius = Math.min(width * 0.293, height * 0.298);
    return { x: -radius * 0.67, y: height * 0.43, radius };
  }
  if (width < 1030) {
    const radius = Math.min(width * 0.268, height * 0.39);
    return { x: -radius * 0.61, y: height * 0.46, radius };
  }
  const radius = Math.min(height * 0.43, width * 0.252, 300);
  return { x: -radius * 0.52, y: height * 0.47, radius };
}

export type TrackPlan = {
  angles: number[];
  x: number;
  y: number;
  dock?: boolean;
};
export type OrbitTarget = { width: number; height: number; angles: number[] };
type Rect = { left: number; right: number; top: number; bottom: number };
type Size = { width: number; height: number };
const intersects = (a: Rect, b: Rect) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const limit = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max));

export function makeChart(width: number, height: number) {
  const sun = sunLayout(width, height),
    phone = width < 570,
    wide = width >= 1030;
  const scale = phone
    ? Math.min(width / 670, height / 833)
    : wide
      ? Math.min(1.14, width / 1350, height / 744)
      : Math.min(0.89, width / 975, height / 721);
  let inner = 0;
  const anchors = (phone ? narrow : medium).map(([x, y]) => {
    const dx = (width * x) / 100 - sun.x,
      dy = (height * y) / 100 - sun.y;
    const distance = Math.max(Math.hypot(dx, dy), inner + width * 0.035);
    inner = distance;
    return { distance, angle: Math.asin(dy / distance) };
  });
  const span = Math.min(height, width * 0.92);
  const row = rest.map((y) => sun.y + (y - 0.47) * span);
  const tracks = radii.map((r, i) => {
    const distance = wide ? reach[i] * width - sun.x : anchors[i].distance;
    return {
      distance,
      radius: r * scale,
      angle: wide ? Math.asin((row[i] - sun.y) / distance) : anchors[i].angle,
    };
  });
  const angles = tracks.map((t) => t.angle);
  function at(i: number, angle: number) {
    const t = tracks[i];
    return {
      x: sun.x + t.distance * Math.cos(angle),
      y: sun.y + t.distance * Math.sin(angle),
      radius: t.radius,
    };
  }
  const drift = wide
    ? Math.min(height * 0.012, 10)
    : Math.min(width * 0.009, height * 0.012, 8);
  function points(time: number, reduced = false, target = angles) {
    return tracks.map((t, i) =>
      at(
        i,
        target[i] +
          (reduced
            ? 0
            : (Math.sin(time / (3900 + i * 390) + i) * drift) / t.distance),
      ),
    );
  }
  function path(i: number) {
    const r = tracks[i].distance;
    return `M${sun.x} ${sun.y - r}a${r} ${r} 0 1 1 0 ${2 * r}`;
  }

  // Place the note beside the selected orbit. Search nearby angles, minimizing
  // travel and preserving the vertical order of planets on adjacent tracks.
  function arrange(
    active: number,
    card: Size,
    labels: Size[],
    privacy = false,
  ): TrackPlan {
    if (!wide) return { x: 0, y: 0, angles };
    const w = card.width,
      h = card.height;
    const options = tracks.map(({ radius: r, distance }, i) => {
      const half = Math.max(22, r),
        pad = drift + 5;
      const side =
        Math.max(
          half + 8,
          r * (i === 5 ? 2.15 : i === 2 || i === 4 ? 1.63 : 1.23),
          labels[i].width / 2,
        ) + pad;
      const up =
        Math.max(half + 8, r * (i === 6 ? 1.52 : i === 4 ? 1.36 : 1.22)) + pad;
      const down = half + labels[i].height + 14 + pad;
      const choices = [row[i]];
      for (let y = up + 4; y <= height - down; y += 9) choices.push(y);
      choices.push(height - down - 2);
      return choices
        .filter((y) => y >= up && y <= height - down)
        .map((y) => {
          const angle = Math.asin((y - sun.y) / distance);
          const { x } = at(i, angle);
          const rect = {
            left: x - side,
            right: x + side,
            top: y - up,
            bottom: y + down,
          };
          return {
            x,
            y,
            angle,
            rect,
            cost: Math.abs(y - row[i]) * (i === active ? 8 : 1),
          };
        })
        .filter((o) => o.rect.left >= 0 && o.rect.right <= width)
        .sort((a, b) => a.cost - b.cost);
    });
    const p = at(active, angles[active]);
    const gap =
      Math.max(
        labels[active].width / 2,
        p.radius * (active === 5 ? 2.15 : 1.4),
      ) + 28;
    const xs = [
      p.x + gap,
      p.x - w - gap,
      p.x - w * 0.5,
      ...options
        .map((items) => items[0]?.rect.right + 6)
        .filter(Number.isFinite),
      ...[0.33, 0.37, 0.42, 0.46, 0.5, 0.54, 0.59, 0.64, 0.69, 0.74].map(
        (v) => width * v - w / 2,
      ),
    ];
    const ys = [
      p.y - h * 0.45,
      p.y - h - gap,
      p.y + gap + 36,
      ...options
        .map((items) => items[0]?.rect.bottom + 11)
        .filter(Number.isFinite),
      ...[0.24, 0.34, 0.43, 0.48, 0.53, 0.62, 0.74].map(
        (v) => height * v - h / 2,
      ),
    ];
    let best: TrackPlan | undefined,
      score = Infinity;
    const order = [5, 4, 2, 0, 1, 3, 6, 7];
    for (const left of new Set(
      xs.map((v) =>
        Math.round(limit(v, sun.x + sun.radius * 1.32, width - w - 16)),
      ),
    )) {
      for (const top of new Set(
        ys.map((v) => Math.round(limit(v, 25, height - h - 17))),
      )) {
        const note = {
          left: left - 5,
          right: left + w + 5,
          top: top - 10,
          bottom: top + h + 5,
        };
        const chosen: (typeof options)[number] = [];
        const cx = left + w / 2,
          cy = top + h / 2;
        let cost = privacy
          ? Math.hypot(cx - width * 0.54, cy - height * 0.5) * 3
          : Math.hypot(cx - p.x, cy - p.y);
        for (const i of order) {
          if (cost >= score) break;
          const choice = options[i].find(
            (a) =>
              !intersects(a.rect, note) &&
              chosen.every((b, j) => {
                if (intersects(a.rect, b.rect)) return false;
                // A pair cannot exchange sides on the way to a new layout.
                if (Math.abs(i - j) === 1) {
                  if ((a.y - b.y) * (rest[i] - rest[j]) < 0) return false;
                  const pair = Math.min(i, j);
                  if (pair === 0 || pair === 3) {
                    const upper = rest[i] < rest[j] ? a : b,
                      lower = upper === a ? b : a;
                    if (upper.rect.bottom > lower.rect.top) return false;
                  }
                }
                return true;
              }),
          );
          if (!choice) break;
          chosen[i] = choice;
          cost += choice.cost * 0.49;
        }
        if (chosen.filter(Boolean).length === 8 && cost < score) {
          score = cost;
          best = { x: left, y: top, angles: chosen.map((c) => c.angle) };
        }
      }
    }
    // Large accessibility fonts can make the card taller than the free sky.
    return best ?? { x: (width - w) / 2, y: height, angles, dock: true };
  }
  return { path, points, angles, arrange };
}

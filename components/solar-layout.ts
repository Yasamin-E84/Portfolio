export type SolarPoint = { x: number; y: number; radius: number };
export type SolarFrame = {
  points: SolarPoint[];
  width: number;
  height: number;
};

// Each anchor has space for a sphere, its largest selection ring and a caption.
// Keep an open belt between the inner and outer planets for the moving note.
const wide = [
  [27, 42],
  [40, 11],
  [60, 12],
  [82, 12],
  [31, 77],
  [66, 80],
  [87, 46],
  [89, 80],
];
const medium = [
  [19, 14],
  [38, 16],
  [64, 15],
  [87, 17],
  [39, 48],
  [70, 48],
  [24, 80],
  [80, 80],
];
const narrow = [
  [18, 14],
  [49, 12],
  [81, 15],
  [37, 43],
  [71, 46],
  [24, 76],
  [52, 77],
  [83, 74],
];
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

function orbit(width: number, height: number, index: number) {
  const phone = width < 570,
    desktop = width >= 1030;
  const [px, py] = (phone ? narrow : desktop ? wide : medium)[index];
  const sun = sunLayout(width, height);
  const dx = (px * width) / 100 - sun.x,
    dy = (py * height) / 100 - sun.y;
  const tilt = [-0.08, 0.12, -0.16, 0.18, -0.12, 0.08, -0.2, 0.06][index];
  const c = Math.cos(tilt),
    s = Math.sin(tilt);
  const u = dx * c + dy * s,
    v = -dx * s + dy * c;
  const ry = Math.max(
    Math.abs(v) + height * 0.16,
    height * (0.31 + index * 0.045),
  );
  const angle = Math.asin(v / ry),
    rx = u / Math.cos(angle);
  const scale = phone
    ? Math.min(width / 660, height / 833)
    : desktop
      ? Math.min(1.17, width / 1310, height / 697)
      : Math.min(0.89, width / 921, height / 721);
  // A bound on arc length keeps even the outermost planet inside its lane.
  const drift = Math.min(
    0.035,
    Math.min(width * 0.011, height * 0.017, 16) / Math.max(rx, ry),
  );
  return {
    cx: sun.x,
    cy: sun.y,
    c,
    s,
    rx,
    ry,
    angle,
    drift,
    radius: radii[index] * scale,
  };
}
function onOrbit(shape: ReturnType<typeof orbit>, angle: number) {
  const x = Math.cos(angle) * shape.rx,
    y = Math.sin(angle) * shape.ry;
  return {
    x: shape.cx + x * shape.c - y * shape.s,
    y: shape.cy + x * shape.s + y * shape.c,
    radius: shape.radius,
  };
}
export function makeChart(width: number, height: number) {
  const paths = radii.map((_, i) => orbit(width, height, i));
  return {
    points(time: number, reduced = false) {
      return paths.map((p, i) =>
        onOrbit(
          p,
          p.angle +
            (reduced ? 0 : Math.sin(time / (5100 + i * 610) + i) * p.drift),
        ),
      );
    },
    path(index: number) {
      const p = paths[index];
      return Array.from({ length: 161 }, (_, i) => {
        const pt = onOrbit(p, (Math.PI * i) / 80);
        return `${i ? "L" : "M"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }).join(" ");
    },
  };
}

export type Bounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

// Test the edges of free space as well as the four sides of the active planet.
// Work from fixed anchors so a slowly drifting planet can't make the note jump.
export function placePlanetNote(
  frame: SolarFrame,
  active: number,
  w: number,
  h: number,
  labels: { width: number; height: number }[],
) {
  const { points, width, height } = frame;
  const sun = sunLayout(width, height);
  const keepOut: Bounds[] = points.map(({ x, y, radius: r }, i) => {
    const half = Math.max(22, r);
    const dx =
      Math.max(half + 9, r * (i === 5 ? 2.14 : 1.25), labels[i].width / 2) +
      width * 0.011 +
      6;
    return {
      left: x - dx,
      right: x + dx,
      top:
        y -
        Math.max(half + 8, r * (i === 6 ? 1.55 : i === 4 ? 1.44 : 1.17)) -
        height * 0.017 -
        7,
      bottom: y + half + labels[i].height + height * 0.017 + 18,
    };
  });
  const p = points[active],
    gap = p.radius + 50;
  const xs = [
    p.x + gap,
    p.x - w - gap,
    p.x - w / 2,
    p.x - w * 0.7,
    p.x - w * 0.3,
    ...keepOut.flatMap((r) => [r.left - w, r.right]),
  ];
  const ys = [
    p.y - h * 0.4,
    p.y - h - gap,
    p.y + gap,
    ...keepOut.flatMap((r) => [r.top - h, r.bottom]),
  ];
  let score = Infinity,
    best = { x: 0, y: 0 };
  for (const left of xs)
    for (const top of ys) {
      const x = Math.max(
        sun.x + sun.radius * 1.09,
        Math.min(left, width - w - 18),
      );
      const y = Math.max(24, Math.min(top, height - h - 17));
      let cost = Math.hypot(p.x - x - w / 2, p.y - y - h / 2);
      for (const r of keepOut) {
        const dx = Math.min(x + w, r.right) - Math.max(x, r.left),
          dy = Math.min(y + h, r.bottom) - Math.max(y, r.top);
        if (dx > 0.01 && dy > 0.01) cost += 1000 + dx * dy;
      }
      if (cost < score) {
        score = cost;
        best = { x, y };
      }
    }
  return best;
}

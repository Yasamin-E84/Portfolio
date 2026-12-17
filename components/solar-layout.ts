export type SolarPoint = { x: number; y: number; radius: number };
export type SolarFrame = {
  points: SolarPoint[];
  width: number;
  height: number;
};

// Each anchor has space for a sphere, its largest selection ring and a caption.
// The lower left of the wide chart is reserved for the notebook.
const wide = [
  [21, 26],
  [40, 14],
  [58, 22],
  [79, 13],
  [42, 54],
  [69, 54],
  [89, 48],
  [53, 81],
];
const medium = [
  [15, 14],
  [38, 16],
  [64, 15],
  [87, 17],
  [34, 48],
  [70, 48],
  [24, 80],
  [80, 80],
];
const narrow = [
  [18, 14],
  [49, 12],
  [81, 15],
  [32, 43],
  [71, 46],
  [20, 75],
  [52, 77],
  [83, 74],
];
const radii = [30, 41, 50, 34, 61, 48, 41, 40];

export function sunLayout(width: number, height: number) {
  if (width < 570)
    return {
      x: -width * 0.18,
      y: height * 0.39,
      radius: Math.min(width * 0.237, height * 0.24),
    };
  if (width < 1030)
    return {
      x: -width * 0.13,
      y: height * 0.46,
      radius: Math.min(width * 0.212, height * 0.288),
    };
  const radius = Math.min(height * 0.218, width * 0.17, 290);
  return { x: -radius * 0.38, y: height * 0.228, radius };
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

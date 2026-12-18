import * as THREE from "three";

import { paintSurface } from "./planet-surfaces";

function randomGenerator(seed: number) {
  let value = seed * 7919;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) | 0;
    return (value >>> 0) / 4294967296;
  };
}

// Dense ochre stippling with shorter, brighter marks over the magnetic filaments.
function paintSun(ctx: CanvasRenderingContext2D, random: () => number) {
  const turn = Math.PI * 2;
  for (let i = 0; i < 9400; i++) {
    const x = random() * 512,
      y = random() * 256;
    const angle =
      Math.sin(y * 0.106 + Math.cos(x * 0.113)) * 1.6 +
      Math.cos(x * 0.06 - y * 0.02);
    const heat =
      Math.sin(x * 0.075 + Math.cos(y * 0.122)) +
      Math.sin(y * 0.18 + Math.sin(x * 0.132)) +
      random() * 1.7;
    ctx.fillStyle =
      heat < 0 ? "#a0331970" : heat > 1.55 ? "#fff1a57d" : "#ee681634";
    ctx.beginPath();
    ctx.ellipse(x, y, 1 + random() * 5, 0.45 + random() * 1.5, angle, 0, turn);
    ctx.fill();
  }
  for (let i = 0; i < 120; i++) {
    const x = random() * 512,
      y = random() * 220 + 18,
      r = 3 + random() * 14;
    const a = random() * turn;
    for (let n = 0; n < 6; n++) {
      ctx.strokeStyle = n < 2 ? "#9f391e88" : "#ffeda1a1";
      ctx.lineWidth = 0.25 + random() * 0.65;
      ctx.beginPath();
      ctx.ellipse(
        x,
        y,
        r + n * 0.6,
        r * 0.47 + n * 0.43,
        a,
        a * 0.55,
        a * 0.55 + random() * 2.9,
      );
      ctx.stroke();
    }
  }
  for (const [x, y, r] of [
    [108, 110, 4],
    [114, 114, 1.8],
    [154, 144, 2.4],
    [87, 154, 2],
    [235, 112, 4],
    [360, 137, 3],
    [455, 108, 3],
  ]) {
    for (let i = 0; i < 50; i++) {
      const angle = random() * turn,
        d = random() * r;
      ctx.fillStyle = d < r * 0.62 ? "#663220bb" : "#aa4b22a8";
      ctx.beginPath();
      ctx.ellipse(
        x + d * Math.cos(angle),
        y + d * 0.72 * Math.sin(angle),
        r * 0.5,
        r * 0.22,
        angle,
        0,
        turn,
      );
      ctx.fill();
    }
  }
}

/** Baked pigment, paper tooth, and crossed pencil marks; no work per animation frame. */
function pigmentCanvas(color: string, seed: number, world: string) {
  const solar = world === "Sun";
  const canvas = document.createElement("canvas");
  const scale = solar ? 2 : world === "Earth" ? 1 : 0.75;
  canvas.width = 512 * scale;
  canvas.height = 256 * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  const random = randomGenerator(seed);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 256);

  if (solar) paintSun(ctx, random);
  else paintSurface(ctx, world, random);
  // Uneven, translucent patches imitate a lightly worked colored-pencil surface.
  for (let i = 0; i < 180; i++) {
    const x = random() * 512,
      y = random() * 256;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      12 + random() * 45,
      3 + random() * 12,
      random(),
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = i % 3 ? "rgba(242,227,197,.055)" : "rgba(78,67,51,.045)";
    ctx.fill();
  }

  // Short strokes are deliberately broken and slightly misregistered, not a grid filter.
  for (let pass = 0; pass < 2; pass++) {
    for (let y = -24; y < 280; y += 6) {
      for (let x = -32; x < 544; x += 12) {
        if (random() > (pass ? 0.59 : 0.87)) continue;
        const px = x + random() * 8,
          py = y + random() * 5;
        const length = 10 + random() * 21;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(
          px + length,
          py + length * (pass ? -0.65 : 0.72) + random() * 2,
        );
        ctx.strokeStyle = `rgba(49,43,34,${solar ? 0.065 + random() * 0.135 : 0.13 + random() * 0.23})`;
        ctx.lineWidth = 0.65 + random() * 0.65;
        ctx.stroke();
      }
    }
  }

  // A few drifting contour marks suggest land, clouds, and pencil construction studies.
  for (let row = 0; row < 12; row++) {
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 3) {
      const y =
        row * 23 +
        Math.sin(x * 0.026 + seed + row) * 7 +
        Math.sin(x * 0.083) * 2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(58,50,38,.14)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  for (let i = 0; i < 9000 * scale; i++) {
    ctx.fillStyle = i % 3 ? "rgba(250,239,214,.19)" : "rgba(55,45,32,.12)";
    ctx.fillRect(
      random() * 512,
      random() * 256,
      0.5 + random(),
      0.4 + random(),
    );
  }
  return canvas;
}

// Orthographic projection of the same painted hemisphere for devices without WebGL.
export function drawStill(
  canvas: HTMLCanvasElement,
  color: string,
  seed: number,
  world: string,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const texture = pigmentCanvas(color, seed, world);
  const { width: w, height: h } = texture;
  const source = texture.getContext("2d")!.getImageData(0, 0, w, h).data;
  const size = canvas.width,
    out = ctx.createImageData(size, size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (2 * i + 1) / size - 1,
        y = (2 * j + 1) / size - 1;
      const r2 = x * x + y * y;
      if (r2 >= 1) continue;
      const z = Math.sqrt(1 - r2);
      const u = Math.floor(w * (0.25 + Math.atan2(x, z) / (2 * Math.PI)));
      const v = Math.floor(h * (0.5 + Math.asin(y) / Math.PI));
      const a = 4 * (v * w + u),
        b = 4 * (j * size + i);
      const shade =
        world === "Sun"
          ? 0.78 + 0.22 * z
          : 0.65 + 0.4 * Math.max(0, 0.76 * z - 0.54 * x - 0.35 * y);
      for (let k = 0; k < 3; k++) out.data[b + k] = source[a + k] * shade;
      out.data[b + 3] = 255;
    }
  ctx.putImageData(out, 0, 0);
}

export function pigmentTexture(color: string, seed: number, world = "Sun") {
  const map = new THREE.CanvasTexture(pigmentCanvas(color, seed, world));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

export function pencilShading() {
  const tones = new Uint8Array([65, 125, 195, 245]);
  const map = new THREE.DataTexture(tones, tones.length, 1, THREE.RedFormat);
  map.minFilter = THREE.NearestFilter;
  map.magFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}

function imperfectCircle(
  radius: number,
  seed: number,
  z = 0,
  start = 0,
  end = Math.PI * 2,
) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 180; i++) {
    const angle = start + ((end - start) * i) / 180;
    const r =
      radius +
      Math.sin(angle * 7 + seed) * 0.006 +
      Math.sin(angle * 19 + seed) * 0.003;
    points.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, z));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

/** Camera-facing contour marks stay legible while the physical sphere turns underneath. */
export function inkContours(seed: number, solar = false) {
  const group = new THREE.Group();
  const material = new THREE.LineBasicMaterial({
    color: solar ? "#dbc18a" : "#dbd1b9",
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  group.add(new THREE.Line(imperfectCircle(1.014, seed), material));
  const second = new THREE.Line(
    imperfectCircle(1.047, seed + 4),
    material.clone(),
  );
  second.material.opacity = 0.32;
  second.position.set(0.008, -0.008, 0);
  group.add(second);
  if (!solar) {
    const construction = new THREE.Line(
      imperfectCircle(1.19, seed, -0.03, 0.4 + seed, 4.8 + seed),
      new THREE.LineDashedMaterial({
        color: "#c8c2d2",
        transparent: true,
        opacity: 0.43,
        dashSize: 0.08,
        gapSize: 0.055,
        depthWrite: false,
      }),
    );
    construction.computeLineDistances();
    construction.rotation.z = seed * 0.7;
    group.add(construction);
  } else {
    const random = randomGenerator(seed);
    // Curved pencil strokes rising above the limb, with uneven filament lengths.
    const loops: THREE.Vector3[] = [];
    for (const angle of [0.24, 1.2, 2.55, 3.55, 4.2, 5.48]) {
      const size = 0.06 + random() * 0.16;
      for (let j = 0; j < 8; j++) {
        const span = size * (0.35 + random() * 0.4);
        const length = size * (0.5 + random() * 0.65);
        let last: THREE.Vector3 | undefined;
        for (let k = 0; k <= 24; k++) {
          const t = k / 24;
          const a =
            angle -
            span * Math.cos(t * Math.PI) +
            Math.sin(t * Math.PI) * 0.035;
          const r = 1 + length * Math.sin(t * Math.PI) + random() * 0.009;
          const v = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -0.025);
          if (last) loops.push(last, v);
          last = v;
        }
      }
    }
    group.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(loops),
        new THREE.LineBasicMaterial({
          color: "#f79946",
          transparent: true,
          opacity: 0.54,
          depthWrite: false,
        }),
      ),
    );
    const rays: THREE.Vector3[] = [];
    for (let i = 0; i < 82; i++) {
      const angle = (i / 82) * Math.PI * 2 + random() * 0.024;
      const inner = 1.025 + random() * 0.04;
      const outer = inner + (i % 3 ? 0.032 : 0.095) + random() * 0.065;
      rays.push(
        new THREE.Vector3(
          Math.cos(angle) * inner,
          Math.sin(angle) * inner,
          -0.03,
        ),
        new THREE.Vector3(
          Math.cos(angle + 0.014) * outer,
          Math.sin(angle + 0.014) * outer,
          -0.03,
        ),
      );
    }
    group.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(rays),
        material.clone(),
      ),
    );
  }
  return group;
}

export function sketchedRings(ice = false) {
  const group = new THREE.Group();
  const material = new THREE.LineBasicMaterial({
    color: ice ? "#a5d3e3" : "#e5cda4",
    transparent: true,
    opacity: ice ? 0.44 : 0.73,
    depthWrite: false,
  });
  for (let i = 0; i < (ice ? 2 : 4); i++) {
    group.add(
      new THREE.Line(imperfectCircle(1.37 + i * 0.18, 12 + i), material),
    );
  }
  if (ice) {
    group.rotation.set(1.38, 0, 1.28, "ZXY");
    group.scale.setScalar(0.88);
    return group;
  }
  const marks: THREE.Vector3[] = [];
  for (let i = 0; i < 95; i++) {
    const angle = (i / 95) * Math.PI * 2;
    marks.push(
      new THREE.Vector3(Math.cos(angle) * 1.39, Math.sin(angle) * 1.39, 0),
      new THREE.Vector3(
        Math.cos(angle + 0.06) * 1.91,
        Math.sin(angle + 0.06) * 1.91,
        0,
      ),
    );
  }
  group.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(marks),
      material,
    ),
  );
  group.rotation.set(1.08, 0, -0.34, "ZXY");
  return group;
}

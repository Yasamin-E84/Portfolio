// Equirectangular ink studies. The front meridian of the Three sphere is x=128.
type Pen = CanvasRenderingContext2D;
type Random = () => number;

function oval(
  ctx: Pen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  angle = 0,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function wash(ctx: Pen, d: string, fill: string, stroke?: string) {
  const path = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (stroke) {
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = stroke;
    ctx.stroke(path);
  }
}

function earth(ctx: Pen, rand: Random) {
  // Coastlines in longitude / latitude, with Africa and Europe facing the reader.
  ctx.save();
  ctx.translate(128 - (18 * 512) / 360, 128);
  ctx.scale(512 / 360, -256 / 180);
  const shores = [
    "M-17 15 L-16 24 -10 29 -6 36 1 35 10 37 12 33 19 31 22 33 32 31 35 24 40 13 43 11 51 12 47 4 42 -1 39 -10 41 -15 35 -22 33 -27 25 -34 18 -35 12 -23 13 -12 9 -3 10 4 3 6 -6 5 -13 9 Z",
    "M-9 36 L-10 43 -2 44 -5 49 5 51 8 54 14 54 18 58 24 60 27 69 37 66 43 68 51 65 62 69 69 72 78 70 85 74 103 77 118 73 128 72 142 73 160 69 179 66 168 61 160 54 156 49 155 60 144 58 139 51 132 43 128 41 127 34 121 40 119 36 122 30 117 23 108 21 106 16 109 11 104 8 100 14 102 3 97 10 94 19 89 22 86 21 81 16 78 7 74 12 71 21 67 24 60 25 56 27 48 30 55 23 58 23 55 17 44 12 39 22 34 30 36 36 28 36 26 41 33 43 38 46 32 47 26 44 24 38 21 37 17 43 13 45 17 39 15 37 9 44 4 43 -2 37 Z",
    "M5 58L6 63 16 69 24 71 30 70 24 65 18 61 16 56 12 57 11 60Z M-6 50L-3 55 -6 57 -4 59 1 52 Z M-11 51L-10 55 -6 55 -6 51Z",
    "M49 -12L50 -17 47 -25 44 -25 44 -19 Z M130 31L137 36 141 43 141 37 135 32Z",
    "M113 -22 L122 -17 128 -14 136 -12 141 -17 143 -11 149 -20 153 -28 150 -35 142 -39 133 -32 124 -33 115 -35 Z M96 5L105 0 107 -6 102 -4Z M109 5L119 7 118 -4 111 -3Z M130 -2 L143 -3 151 -10 140 -8Z",
    "M-74 77L-60 81 -29 83 -12 80 -21 71 -42 59 -53 63 -59 72 Z",
    "M-81 9L-74 12 -67 10 -60 7 -50 1 -42 -3 -34 -7 -40 -18 -44 -23 -54 -26 -57 -36 -63 -43 -67 -55 -74 -50 -72 -32 -76 -15 -82 -4Z",
    "M-168 66L-154 71 -135 69 -124 70 -115 68 -95 72 -85 67 -94 60 -80 54 -75 62 -60 55 -55 49 -66 45 -75 39 -81 31 -80 25 -90 30 -96 27 -94 18 -86 21 -78 9 -83 8 -94 15 -106 21 -114 31 -124 42 -127 52 -141 59 -156 57 -165 60Z",
  ];
  for (const offset of [0, 360]) {
    ctx.save();
    ctx.translate(offset, 0);
    for (const coast of shores) wash(ctx, coast, "#94b071", "#315e54");
    wash(
      ctx,
      "M-15 20L-4 32 11 32 28 29 35 20 32 15 9 14 -5 16Z M38 28L48 29 56 22 44 14Z M51 34L72 28 89 35 105 44 86 48Z M119 -23L143 -18 147 -28 130 -31Z",
      "#e4bd78",
    );
    wash(
      ctx,
      "M-9 11L9 9 15 12 29 9 36 0 25 -12 14 -5 10 5Z M-75 5L-58 5 -45 -8 -67 -17Z",
      "#45775a",
    );
    wash(
      ctx,
      "M-69 76L-55 80 -18 79 -32 68 -45 62 -56 68Z M63 36L76 41 94 33 90 29 79 34Z",
      "#fcf2d2",
    );
    ctx.restore();
  }
  ctx.restore();
  for (const y of [4, 251])
    for (let x = 0; x < 512; x += 6)
      oval(ctx, x, y, 12, rand() * 16 + 5, "#f2f0dc");
  for (let i = 0; i < 55; i++) {
    const x = rand() * 512,
      y = 28 + rand() * 193;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * 0.8 - 0.4);
    wash(
      ctx,
      "M-23 4Q-9 -2 1 -1 Q6 -6 13 -3L25 -7Q18 0 3 2L-9 2Z",
      "rgba(255,253,228,.74)",
    );
    ctx.restore();
  }
}

function bands(ctx: Pen, world: string, rand: Random) {
  const jupiter = world === "Jupiter",
    venus = world === "Venus",
    neptune = world === "Neptune",
    uranus = world === "Uranus";
  const palette = jupiter
    ? [
        "#b4734b",
        "#efd194",
        "#fff0cb",
        "#bc633e",
        "#804031",
        "#e9ac69",
        "#fbe4b9",
      ]
    : venus
      ? ["#e5a04f", "#f9d890", "#cb7430", "#fce5ad"]
      : neptune
        ? ["#3466b1", "#78a2de", "#203a86", "#5785ce"]
        : uranus
          ? ["#9ddedc", "#dafff3", "#5da5b7", "#88cad0"]
          : ["#bb894b", "#f7da9e", "#f6ecca", "#d9ae6a"];
  for (let row = 0; row < 58; row++) {
    const y = row * 4.5;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 2) {
      const a = (x * Math.PI) / 256;
      const wave = venus
        ? 9 * Math.sin(a * 2 + y * 0.04) + 3 * Math.cos(a * 6 - y * 0.07)
        : (jupiter ? 2.8 : 1.4) * Math.sin(a * 5 + y * 0.12) +
          Math.cos(a * 14 + y * 0.04);
      ctx.lineTo(x, y + wave + rand() * 1.6);
    }
    ctx.strokeStyle = palette[Math.floor(rand() * palette.length)];
    ctx.globalAlpha =
      (uranus ? 0.18 : neptune ? 0.4 : 0.81) * (0.4 + rand() * 0.6);
    ctx.lineWidth = 1 + rand() * (jupiter ? 13 : venus ? 15 : 8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (jupiter || neptune) {
    const x = jupiter ? 146 : 114,
      y = jupiter ? 157 : 148;
    for (let i = 0; i < 6; i++)
      oval(
        ctx,
        x + i * 0.6,
        y,
        26 - i * 3.8,
        14 - i * 2,
        jupiter
          ? ["#ffdfaa", "#974027", "#e89658", "#aa4131", "#d6613e", "#9c3428"][
              i
            ]
          : ["#92bdee", "#395691", "#283979", "#202c69", "#172954", "#1b2860"][
              i
            ],
        -0.17,
      );
    for (let i = 0; i < 13; i++)
      oval(
        ctx,
        rand() * 512,
        rand() * 162 + 48,
        rand() * 8 + 3,
        1 + rand() * 2,
        "#fff2daaa",
        -0.13,
      );
  }
}
export function paintSurface(ctx: Pen, world: string, rand: Random) {
  if (world === "Earth") earth(ctx, rand);
  else if (world === "Mercury" || world === "Mars") {
    const mars = world === "Mars";
    if (mars) {
      wash(
        ctx,
        "M13 113L42 90 69 101 81 133 123 140 148 119 163 98 191 125 236 159 240 183 197 161 154 166 136 180 101 157 57 152Z M302 62L398 114 362 138 314 105Z",
        "#843c33",
      );
      wash(ctx, "M54 111L89 125 114 121 134 134 97 129 84 132Z", "#efb174");
      oval(ctx, 128, 7, 265, 31, "#f8e3ba");
      oval(ctx, 265, 252, 265, 26, "#e9d1b1");
    }
    for (let i = 0; i < (mars ? 64 : 195); i++) {
      const x = rand() * 512,
        y = 32 + rand() * 190,
        r = 2 + rand() ** 3 * (mars ? 8 : 15);
      oval(ctx, x, y, r, r * 0.91, mars ? "#71312177" : "#4b423d9e");
      oval(
        ctx,
        x + 1,
        y + 1,
        r * 0.86,
        r * 0.78,
        mars ? "#e6955777" : "#e9ded1aa",
      );
      oval(
        ctx,
        x - 1,
        y - 1,
        r * 0.73,
        r * 0.65,
        mars ? "#973c2d77" : "#564e4c99",
      );
    }
  } else bands(ctx, world, rand);
}

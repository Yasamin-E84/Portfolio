import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile, copyFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";

// An alternating diagonal lattice. Two tones keep the signature legible
// when the artwork changes from a white page to a dark scene.
export function signatureSvg(width, height) {
  const scale = Math.max(0.33, Math.min(width, height) / 900);
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <g id="signature" font-family="Arial, sans-serif" font-weight="bold">
        <circle cx="-108" r="21" fill="none" stroke-width="2.2"/>
        <ellipse cx="-108" rx="30" ry="8" transform="rotate(-30 -108 0)" fill="none" stroke-width="1.5"/>
        <text x="-108" y="6" text-anchor="middle" font-size="16" stroke="none">YS</text>
        <text x="-75" y="9" font-size="25" stroke="none">Yasamin Soraghi</text>
      </g>
      <g id="tile">
        <use href="#signature" x="1" y="1.6" fill="#101318" stroke="#101318" opacity=".20"/>
        <use href="#signature" fill="white" stroke="white" opacity=".19"/>
      </g>
      <pattern id="grid" width="496" height="460" patternUnits="userSpaceOnUse" patternTransform="translate(${width / 2} ${height / 2}) rotate(-29) scale(${scale}) translate(-248 -112)">
        <path d="M0 227H496 M0 457H496 M0 -3L496 457 M0 457L496 -3" fill="none" stroke="#161921" stroke-width="1.6" opacity=".065"/>
        <path d="M0 226H496 M0 456H496 M0 -4L496 456 M0 456L496 -4" fill="none" stroke="white" stroke-width="1.6" opacity=".08"/>
        <use href="#tile" x="248" y="112"/>
        <use href="#tile" x="0" y="342"/><use href="#tile" x="496" y="342"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#grid)"/>
  </svg>`;
  return svg;
}

export async function mark(width, height) {
  return sharp(Buffer.from(signatureSvg(width, height)))
    .png()
    .toBuffer();
}

export async function still(source, destination) {
  const { width, height } = await sharp(source).metadata();
  await sharp(source)
    .composite([{ input: await mark(width, height), blend: "atop" }])
    .webp({ quality: 96, alphaQuality: 100 })
    .toFile(destination);
}

const inspect = (file) =>
  JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_streams",
      "-of",
      "json",
      file,
    ]),
  ).streams[0];
const ff = (...args) =>
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });

export async function film(source, destination, limitMB = 24) {
  const scratch = await mkdtemp(join(tmpdir(), "portfolio-preview-"));
  try {
    const { width, height, duration } = inspect(source);
    const overlay = join(scratch, "overlay.png"),
      output = join(scratch, "film.mp4");
    await writeFile(overlay, await mark(width, height));
    const cap = ((limitMB - 1) * 8000) / Number(duration);
    for (const fraction of [0.9, 0.72, 0.55]) {
      const rate = Math.round(Math.min(cap * fraction, 13500));
      const encoder =
        process.env.USE_NVENC === "1"
          ? [
              "-c:v",
              "h264_nvenc",
              "-preset",
              "p5",
              "-rc",
              "vbr",
              "-cq",
              "16",
              "-b:v",
              rate + "k",
            ]
          : ["-c:v", "libx264", "-preset", "medium", "-crf", "16"];
      ff(
        "-i",
        source,
        "-i",
        overlay,
        "-filter_complex",
        "[0:v][1:v]overlay=0:0",
        ...encoder,
        "-maxrate",
        Math.round(rate * 1.16) + "k",
        "-bufsize",
        rate + "k",
        "-movflags",
        "+faststart",
        "-pix_fmt",
        "yuv420p",
        "-map_metadata",
        "-1",
        "-c:a",
        "copy",
        output,
      );
      const result = inspect(output);
      if (
        result.width !== width ||
        result.height !== height ||
        Math.abs(result.duration - duration) > 0.08
      )
        throw Error("Video dimensions or duration changed");
      if ((await stat(output)).size < limitMB * 1024 ** 2) {
        await copyFile(output, destination);
        return;
      }
    }
    throw Error("Preview exceeds host size limit");
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [source, out] = process.argv.slice(2);
  if (!source || !out || resolve(source) === resolve(out))
    throw Error("Supply a private master and a separate .webp or .mp4 output");
  if (extname(out) === ".webp") await still(source, out);
  else if (extname(out) === ".mp4") await film(source, out);
  else throw Error("Unsupported output format");
}

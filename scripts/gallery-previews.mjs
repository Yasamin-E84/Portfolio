import sharp from "sharp";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = "public/media";
const output = path.join(root, "thumbs");
const sources = (await readdir(root, { recursive: true }))
  .map((file) => file.replaceAll("\\", "/"))
  .filter(
    (file) =>
      /^(?:projects\/|video\/|illustrator-|glam-touch-|vector-|scalp-|brew-studio|ys-(?:medallion|orbit|orrery))/.test(
        file,
      ) && file.endsWith(".webp"),
  )
  .sort();

// Resize the already signed exports only. The original URLs stay available to the viewer.
for (const file of sources) {
  const dest = path.join(output, file);
  await mkdir(path.dirname(dest), { recursive: true });
  const side = file.startsWith("video/") ? 640 : 800;
  await sharp(path.join(root, file))
    .resize({
      width: side,
      height: side,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82, effort: 5 })
    .toFile(dest);
}
await writeFile(
  "lib/preview-files.json",
  JSON.stringify(sources, null, 2) + "\n",
);
for (const theme of ["darkYasi", "lightYasi"]) {
  const svg = await readFile(path.join(root, "theme", theme + ".svg"), "utf8");
  const webp = Buffer.from(svg.match(/base64,([^"]+)/)[1], "base64");
  await sharp(webp)
    .resize(252)
    .webp({ quality: 85 })
    .toFile(path.join(output, theme + ".webp"));
}
await sharp(path.join(root, "ys-logo.png"))
  .resize(144)
  .webp({ quality: 90 })
  .toFile(path.join(output, "ys-logo.webp"));
console.log(sources.length, "gallery previews");

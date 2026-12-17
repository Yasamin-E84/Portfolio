import { spawn } from "node:child_process";
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const isRootExport =
  process.env.STATIC_ROOT_EXPORT === "true" || process.argv.includes("--root");
const exportBasePath = isRootExport ? "" : "/Portfolio";
const exportSiteUrl = isRootExport
  ? process.env.STATIC_SITE_URL || "https://yasamin-soraghi.pages.dev"
  : "https://yasamin-e84.github.io/Portfolio";
const backupRoot = path.join(root, ".pages-build-backup");
const disabled = [
  [path.join(root, "app", "api"), path.join(backupRoot, "api")],
  [
    path.join(root, "app", "[locale]", "[...missing]"),
    path.join(backupRoot, "missing"),
  ],
  [path.join(root, "proxy.ts"), path.join(backupRoot, "proxy.ts")],
];

async function exists(target) {
  try {
    await readFile(target);
    return true;
  } catch {
    try {
      await readdir(target);
      return true;
    } catch {
      return false;
    }
  }
}

async function run(command, args, env) {
  await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      shell: true,
      stdio: "inherit",
    });
    child.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${command} exited with ${code}`)),
    );
    child.on("error", reject);
  });
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(target)));
    else files.push(target);
  }
  return files;
}

await rm(backupRoot, { recursive: true, force: true });
await mkdir(backupRoot, { recursive: true });

try {
  for (const [source, destination] of disabled) {
    if (await exists(source)) await rename(source, destination);
  }
  await rm(path.join(root, "out"), { recursive: true, force: true });
  await rm(path.join(root, ".next"), { recursive: true, force: true });
  await run("npm", ["run", "build"], {
    ...process.env,
    GITHUB_PAGES: isRootExport ? "false" : "true",
    STATIC_EXPORT: "true",
    NEXT_PUBLIC_BASE_PATH: exportBasePath,
    NEXT_PUBLIC_SITE_URL: exportSiteUrl,
    NEXT_PUBLIC_STATIC_SITE: "1",
    NEXT_PUBLIC_CONTENT_API: "https://yasamin-portfolio.pwvzvxulmp0yw4u-ov3ihdw92l2.workers.dev/api/content",
    NEXT_PUBLIC_ADMIN_ORIGIN: "https://yasamin-portfolio.pwvzvxulmp0yw4u-ov3ihdw92l2.workers.dev",
  });

  const outputRoot = path.join(root, "out");
  // Full-resolution films are hosted once on the GitHub mirror.
  if (isRootExport) {
    // Restrict capture requests initiated by this document and embedded demos.
    await writeFile(path.join(outputRoot, "_headers"), "/*\n  Permissions-Policy: display-capture=()\n/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n/media/thumbs/*\n  Cache-Control: public, max-age=86400, stale-while-revalidate=604800\n/fonts/*\n  Cache-Control: public, max-age=604800\n");
    for (const file of await walk(path.join(outputRoot, "media", "video", "rwby"))) {
      if (file.endsWith(".mp4")) await rm(file);
    }
  }
  // The canvas is client-only. Start downloading its script alongside the
  // homepage HTML instead of waiting for React to hydrate and request it.
  const chunks = path.join(outputRoot, "_next", "static", "chunks");
  const solarScripts = [];
  for (const file of await readdir(chunks)) {
    if (!file.endsWith(".js")) continue;
    const source = await readFile(path.join(chunks, file), "utf8");
    if (source.includes("solar-canvas") && source.includes("WebGLRenderer")) {
      solarScripts.push(file);
    }
  }
  if (solarScripts.length === 1) {
    const link = `<link rel="preload" as="script" href="${exportBasePath}/_next/static/chunks/${solarScripts[0]}"/>`;
    for (const locale of ["en", "fa"]) {
      const page = path.join(outputRoot, locale, "index.html");
      const html = await readFile(page, "utf8");
      await writeFile(page,html.replace("</head>",link + "</head>"));
    }
  }
  const textExtensions = new Set([
    ".css",
    ".html",
    ".js",
    ".json",
    ".txt",
    ".xml",
  ]);
  for (const file of await walk(outputRoot)) {
    if (!textExtensions.has(path.extname(file))) continue;
    const input = await readFile(file, "utf8");
    const output = exportBasePath
      ? input
          .replaceAll('url("/media/', `url("${exportBasePath}/media/`)
          .replaceAll("url('/media/", `url('${exportBasePath}/media/`)
          .replaceAll("url(/media/", `url(${exportBasePath}/media/`)
          .replaceAll('url("/fonts/', `url("${exportBasePath}/fonts/`)
          .replaceAll("url('/fonts/", `url('${exportBasePath}/fonts/`)
          .replaceAll("url(/fonts/", `url(${exportBasePath}/fonts/`)
      : input;
    if (output !== input) await writeFile(file, output);
    // On Windows, Next can export nested segments with filesystem separators.
    // The browser requests the same segments as dot-separated filenames.
    const parts = path.relative(outputRoot, file).split(path.sep);
    const start = parts.findIndex((part) => part.startsWith("__next."));
    if (start >= 0 && start < parts.length - 1 && file.endsWith(".txt")) {
      const flat = path.join(outputRoot, ...parts.slice(0, start), parts.slice(start).join("."));
      if (await exists(flat)) {
        if ((await readFile(flat, "utf8")) !== output) {
          throw new Error(`Conflicting route segment: ${flat}`);
        }
      } else {
        await writeFile(flat, output, "utf8");
      }
    }
  }
  await writeFile(path.join(outputRoot, ".nojekyll"), "");
} finally {
  for (const [source, destination] of [...disabled].reverse()) {
    if (await exists(destination)) {
      await mkdir(path.dirname(source), { recursive: true });
      await rename(destination, source);
    }
  }
  await rm(backupRoot, { recursive: true, force: true });
}

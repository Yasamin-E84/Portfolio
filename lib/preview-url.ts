import files from "./preview-files.json";
import { basePath } from "./content";
const available = new Set(files);
export function previewUrl(src: string) {
  const prefix = basePath + "/media/";
  if (!src.startsWith(prefix)) return src;
  const file = src.slice(prefix.length).split("?")[0];
  return available.has(file) ? prefix + "thumbs/" + file : src;
}

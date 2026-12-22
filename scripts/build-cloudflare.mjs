// Stage only the public website assets for Cloudflare Workers.
// GitHub Pages continues serving the repository root independently.
import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = join(root, "dist");
const publicPaths = [
  "index.html",
  "heritage-text.js",
  "sources.js",
  "translate.js",
  "list-search.js",
  "data",
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const path of publicPaths) {
  await cp(join(root, path), join(dist, path), { recursive: true });
}
console.log("Cloudflare static assets prepared in dist/");

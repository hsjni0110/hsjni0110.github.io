// Copy only public assets. No HTML, CSS or JavaScript compilation is needed.
import { cp, mkdir } from "node:fs/promises";

await mkdir("dist", { recursive: true });
for (const path of [
  "index.html",
  "404.html",
  "css",
  "js",
  "projects",
  "fonts",
  "images",
  "favicon.svg",
  "resume.pdf",
  "robots.txt",
  "sitemap-0.xml",
  "sitemap-index.xml",
]) {
  await cp(path, "dist/" + path, { recursive: true });
}

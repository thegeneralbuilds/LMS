import { access, readFile } from "node:fs/promises";
import { join } from "node:path";

const dist = join(process.cwd(), "dist");
const requiredFiles = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "lms-icon.svg",
  "lms-icon-192.png",
  "lms-icon-512.png",
];

const failures = [];
for (const file of requiredFiles) {
  try {
    await access(join(dist, file));
  } catch {
    failures.push(\`missing dist/\${file}\`);
  }
}

if (failures.length) {
  console.error("Build verification failed:", failures.join("; "));
  process.exit(1);
}

const html = await readFile(join(dist, "index.html"), "utf8");
if (!html.includes('<div id="root"></div>')) failures.push("application root element is missing");
if (!/assets\/[^"]+\.js/.test(html)) failures.push("built JavaScript entry is not referenced from index.html");
if (!/assets\/[^"]+\.css/.test(html)) failures.push("built CSS asset is not referenced from index.html");

const manifest = JSON.parse(await readFile(join(dist, "manifest.webmanifest"), "utf8"));
if (!manifest.name || !manifest.start_url || !Array.isArray(manifest.icons) || manifest.icons.length < 2) {
  failures.push("web app manifest is incomplete");
}

const serviceWorker = await readFile(join(dist, "sw.js"), "utf8");
if (!serviceWorker.includes("addEventListener") || !serviceWorker.includes("fetch")) {
  failures.push("service worker does not contain expected lifecycle/fetch handlers");
}

if (failures.length) {
  console.error("Build verification failed:", failures.join("; "));
  process.exit(1);
}
console.log("Production artifact smoke test passed.");

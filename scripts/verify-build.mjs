import { access, readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const dist = join(root, "dist");
const requiredFiles = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "lms-icon.svg",
  "lms-icon-192.png",
  "lms-icon-512.png",
];

const fail = (message) => {
  console.error(`Build verification failed: ${message}`);
  process.exitCode = 1;
};

for (const file of requiredFiles) {
  try {
    await access(join(dist, file));
  } catch {
    fail(`missing dist/${file}`);
  }
}

if (process.exitCode) process.exit(process.exitCode);

const html = await readFile(join(dist, "index.html"), "utf8");
if (!html.includes('<div id="root"></div>')) fail("application root element is missing");
if (!/assets\\/[^"]+\\.js/.test(html)) fail("built JavaScript entry is not referenced from index.html");
if (!/assets\\/[^"]+\\.css/.test(html)) fail("built CSS asset is not referenced from index.html");

const manifest = JSON.parse(await readFile(join(dist, "manifest.webmanifest"), "utf8"));
if (!manifest.name || !manifest.start_url || !Array.isArray(manifest.icons) || manifest.icons.length < 2) {
  fail("web app manifest is incomplete");
}

const serviceWorker = await readFile(join(dist, "sw.js"), "utf8");
if (!serviceWorker.includes("addEventListener") || !serviceWorker.includes("fetch")) {
  fail("service worker does not contain expected lifecycle/fetch handlers");
}

if (!process.exitCode) {
  console.log("Production artifact smoke test passed.");
}

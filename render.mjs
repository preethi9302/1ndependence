#!/usr/bin/env node
// Usage: node render.mjs story.json output.jpg
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCENES = ["chennai", "politics", "weather", "cricket", "cinema", "traffic", "business", "national", "general", "rockfort"];
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const [input, output] = process.argv.slice(2);
if (!input || !output) { console.error("Usage: node render.mjs story.json output.jpg"); process.exit(1); }

const story = JSON.parse(readFileSync(input, "utf8"));
const fail = message => { console.error(`${input}: ${message}`); process.exit(1); };
if (!SCENES.includes(story.scene)) fail(`scene must be one of ${SCENES.join(", ")}`);
if (!Array.isArray(story.head) || story.head.length < 1 || story.head.length > 2 || !story.head.every(l => typeof l === "string" && l.trim())) fail("head must be 1 or 2 text lines");
story.highlight ??= 1;

const here = dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(join(here, "template.html")).href + "#" + encodeURIComponent(JSON.stringify(story));
const work = mkdtempSync(join(tmpdir(), "card-"));
const png = join(work, "card.png");
const flags = ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1080,1350", "--virtual-time-budget=3000"];
const extraFlags = (process.env.CHROME_FLAGS || "").split(" ").filter(Boolean);
const run = extra => execFileSync(CHROME, [...flags, ...extraFlags, ...extra, url], { stdio: ["ignore", "pipe", "ignore"], timeout: 60000, encoding: "utf8" });
try {
  if (/<body[^>]*data-overflow/.test(run(["--dump-dom"]))) fail("text is too long for the card; shorten the headline");
  run([`--screenshot=${png}`]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-q:v", "2", resolve(output)]);
  console.log(`rendered ${output}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}

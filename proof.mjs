#!/usr/bin/env node
// Usage: node proof.mjs <shortcode> <channel handle> <output.jpg>
// Opens Instagram's public embed of the post, checks it belongs to the channel and saves a screenshot.
import { execFileSync } from "node:child_process";
import { rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const [code, handle, output] = process.argv.slice(2);
const fail = message => { console.error(message); process.exitCode = 1; };
if (!code || !handle || !output) { console.error("Usage: node proof.mjs <shortcode> <handle> <output.jpg>"); process.exit(1); }

const url = `https://www.instagram.com/p/${code}/embed/captioned/`;
const work = mkdtempSync(join(tmpdir(), "proof-"));
const flags = ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=540,900", "--virtual-time-budget=12000", `--user-data-dir=${join(work, "profile")}`];
const extraFlags = (process.env.CHROME_FLAGS || "").split(" ").filter(Boolean);
const run = extra => execFileSync(CHROME, [...flags, ...extraFlags, ...extra, url], { stdio: ["ignore", "pipe", "ignore"], timeout: 60000, maxBuffer: 30e6, encoding: "utf8" });
try {
  const html = run(["--dump-dom"]).toLowerCase();
  // the embed header links to the owner's profile
  const owner = html.match(/class="usernametext">\s*([a-z0-9._]+)/)?.[1] || html.match(/class="username"[^>]*href="https:\/\/www\.instagram\.com\/([a-z0-9._]+)\//)?.[1];
  if (owner !== handle.toLowerCase()) fail(`could not confirm the source: expected ${handle}, page shows ${owner || "no owner"}`);
  else {
    const png = join(work, "shot.png");
    run([`--screenshot=${png}`]);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-q:v", "3", resolve(output)]);
    console.log(`verified ${handle}: ${output}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

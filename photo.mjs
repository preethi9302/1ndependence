// Finds a free-to-use photo for a story and prepares it for the card.
// Only public-domain (CC0, PDM) and attribution (CC BY, CC BY-SA) licences; never photos from news channels.
// Usage from code: await findPhoto("Bengal tiger", folder, "postId") -> { file, credit } or null
import { execFileSync } from "node:child_process";
import { writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SEARCH = process.env.PHOTO_SEARCH_BASE || "https://api.openverse.org/v1/images/";
const LICENSES = "cc0,pdm,by,by-sa";
const MAX_BYTES = 20 * 1024 * 1024;
const PYTHON = process.env.PYTHON || "python3";

const log = message => console.error(`photo: ${message}`);

async function getJson(url) {
  const response = await fetch(url, { headers: { "user-agent": "around-chennai-cards/1.0" }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`search answered ${response.status}`);
  return response.json();
}

async function download(url, file) {
  const response = await fetch(url, { headers: { "user-agent": "around-chennai-cards/1.0" }, redirect: "follow", signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`download answered ${response.status}`);
  if (!/^image\/(jpeg|png|webp)/.test(response.headers.get("content-type") || "")) throw new Error("not a photo");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error("photo too large");
  writeFileSync(file, bytes);
}

// "Photo: Name · CC BY-SA 4.0 · Wikimedia Commons"; public-domain photos need no credit
export function creditFor(result) {
  if (result.license === "cc0" || result.license === "pdm") return "";
  const licence = `CC ${result.license.toUpperCase()}${result.license_version ? " " + result.license_version : ""}`;
  const where = result.source === "wikimedia" ? "Wikimedia Commons" : result.source === "flickr" ? "Flickr" : result.source;
  return ["Photo: " + String(result.creator || "unknown").replace(/\s+/g, " ").slice(0, 60), licence, where].join(" · ");
}

// strict search first, then looser filters, then the phrase without its last words ("Chennai Central railway station" -> "Chennai Central railway")
async function search(query) {
  const words = query.trim().split(/\s+/);
  const phrases = [words.join(" "), ...(words.length > 2 ? [words.slice(0, -1).join(" ")] : []), ...(words.length > 3 ? [words.slice(0, 2).join(" ")] : [])];
  for (const phrase of phrases) {
    for (const strict of [true, false]) {
      const params = new URLSearchParams({ q: phrase, license: LICENSES, mature: "false", page_size: "20", ...(strict ? { category: "photograph", aspect_ratio: "wide", size: "large" } : {}) });
      const { results = [] } = await getJson(`${SEARCH}?${params}`);
      // landscape and big enough for a 1080px wide card
      const usable = results.filter(r => r.url && r.width >= 1000 && r.width >= r.height * 1.1 && LICENSES.split(",").includes(r.license));
      if (usable.length) return usable;
    }
  }
  return [];
}

export async function findPhoto(query, folder, id) {
  const usable = await search(query);
  if (!usable.length) { log(`nothing free found for "${query}"`); return null; }
  const raw = join(folder, `${id}-photo-source`), out = join(folder, `${id}-photo.png`);
  for (const result of usable.slice(0, 4)) {
    try {
      await download(result.url, raw);
      const mode = execFileSync(PYTHON, [join(here, "cutout.py"), raw, out], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 240000 }).trim();
      if (!existsSync(out)) throw new Error("no picture made");
      log(`"${query}" -> ${result.foreign_landing_url || result.url} (${result.license}, ${mode})`);
      return { file: out, credit: creditFor(result), page: result.foreign_landing_url || result.url };
    } catch (error) { log(`skipped one result for "${query}": ${String(error.stderr || error.message).trim().split("\n").pop()}`); }
  }
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [query, folder = ".", id = "test"] = process.argv.slice(2);
  console.log(JSON.stringify(await findPhoto(query, folder, id)));
}

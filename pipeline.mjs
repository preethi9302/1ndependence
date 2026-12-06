#!/usr/bin/env node
// Deterministic half of the auto-post flow. The AI judges each post; this file enforces RULES.md.
//   node pipeline.mjs next                          the next channels to fetch, in rotation
//   node pipeline.mjs candidates <fetched.json>   list posts that still need a judgement
//   node pipeline.mjs choose <judgements.json>    save judgements, pick at most one story, render its card
//   node pipeline.mjs upload <postId>               host a rendered card and print its public URL
//   node pipeline.mjs published <postId> <mediaId> <permalink>
//   node pipeline.mjs sheet                         log rows not yet in the Google Sheet
//   node pipeline.mjs synced <number...>            mark log rows as written to the sheet
//   node pipeline.mjs failed <postId> <reason>
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { findPhoto } from "./photo.mjs";
import { sensitive, sameStory, unattributed } from "./sensitive.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const LIMITS = { fetchPerRun: Number(process.env.FETCH_PER_RUN) || 4, restPosts: 5, perDay: 8, gapMinutes: 90, cinemaPerDay: 8, minScore: 2, waitMinutes: 30, maxAgeHours: 3, captionChars: 1000, minAppeal: 2, appealPoints: 3, quietFrom: 23, quietTo: 6 };
const POINTS = { chennai: 5, dailyLife: 3, bothChannels: 3, politics: 2, rising: 2, breaking: 1, major: 1 };
const HOUR = 3600, DAY = 86400;

const statePath = process.env.STATE_PATH || join(here, "state.json");
const now = Number(process.env.NOW) || Math.floor(Date.now() / 1000);
const read = path => JSON.parse(readFileSync(path, "utf8"));
const CHANNELS = read(join(here, "sources.json"));
const SOURCES = Object.fromEntries(CHANNELS.map(c => [c.handle, c.name]));
const postUrl = code => `https://www.instagram.com/p/${code}/`;
// every caption ends with one of these, in turn
const FOLLOW = [
  "👉 Follow @around.chennai for more Chennai updates 🔔📍✨",
  "📲 Stay in the loop: follow @around.chennai 🚀🔔",
  "👀 Don't miss the next update. Follow @around.chennai 🔥📰",
  "💜 Your city, your news. Follow @around.chennai 🌆🔔"
];
const fail = message => { console.error(message); process.exit(1); };

// One command at a time: two runs working on the same state once published the same story twice.
const lockPath = statePath + ".lock";
const LOCK_STALE = 10 * 60 * 1000, LOCK_WAIT = Number(process.env.LOCK_WAIT_MS ?? 6 * 60 * 1000);
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
for (const started = Date.now(); ; pause(500)) {
  try { mkdirSync(lockPath); break; } catch (error) {
    if (error.code !== "EEXIST") throw error;
    try { if (Date.now() - statSync(lockPath).mtimeMs > LOCK_STALE) { rmSync(lockPath, { recursive: true, force: true }); continue; } } catch { continue; }
    if (Date.now() - started >= LOCK_WAIT) fail("another run is still working; stop without publishing");
  }
}
process.on("exit", () => rmSync(lockPath, { recursive: true, force: true }));

// read only after the lock is held, so it includes everything earlier commands saved
const state = existsSync(statePath) ? read(statePath) : { posts: {}, published: [] };
const save = () => { writeFileSync(statePath + ".tmp", JSON.stringify(state, null, 1)); renameSync(statePath + ".tmp", statePath); };
const istHour = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(new Date(now * 1000)));
const lastDay = () => state.published.filter(p => now - p.at < DAY);
const median = list => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const fresh = post => now - post.createdUtc <= LIMITS.maxAgeHours * HOUR;
// In the cloud the private settings come from environment variables instead of config.json.
const config = () => {
  const c = existsSync(join(here, "config.json")) ? read(join(here, "config.json")) : {};
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_UPLOAD_PRESET: uploadPreset, PUBLISH } = process.env;
  if (cloudName && uploadPreset) c.cloudinary = { cloudName, uploadPreset };
  if (PUBLISH !== undefined) c.publishing = PUBLISH === "true";
  return c;
};

// Instagram fetches the picture from a public URL, so the card is hosted with an unsigned Cloudinary preset.
async function host(image) {
  const { cloudName, uploadPreset } = config().cloudinary || {};
  if (!cloudName || !uploadPreset) throw new Error("image hosting is not set up in config.json");
  const form = new FormData();
  form.set("upload_preset", uploadPreset);
  form.set("file", new Blob([readFileSync(image)], { type: "image/jpeg" }), "card.jpg");
  const response = await fetch(`${process.env.CLOUDINARY_BASE || "https://api.cloudinary.com/v1_1"}/${encodeURIComponent(cloudName)}/image/upload`, { method: "POST", body: form, signal: AbortSignal.timeout(60000) });
  const body = await response.json();
  if (!response.ok || !body.secure_url) throw new Error(`upload failed: ${body.error?.message || response.status}`);
  return body.secure_url;
}

async function upload(id) {
  const image = join(here, "queue", `${id}.jpg`);
  if (!state.posts[id] || !existsSync(image)) fail("usage: upload <postId> (the card must already be rendered)");
  console.log(await host(image));
}

function next() {
  const start = state.cursor || 0;
  const handles = Array.from({ length: LIMITS.fetchPerRun }, (_, i) => CHANNELS[(start + i) % CHANNELS.length].handle);
  state.cursor = (start + LIMITS.fetchPerRun) % CHANNELS.length;
  save(); console.log(JSON.stringify(handles));
}

// Confirms with Instagram itself that the post belongs to the channel, and keeps a picture of it.
function proof(code, handle) {
  if (!/^[A-Za-z0-9_-]{5,40}$/.test(code || "")) throw new Error("no source post link");
  if (process.env.SKIP_PROOF === "1") return null;
  const output = join(here, "proof", `${code}.jpg`);
  mkdirSync(join(here, "proof"), { recursive: true });
  try { execFileSync("node", [join(here, "proof.mjs"), code, handle, output], { stdio: "pipe", timeout: 150000 }); }
  catch (error) {
    // only where the source is already proven by Instagram's official API may a missing screenshot be accepted
    if (process.env.PROOF_OPTIONAL !== "1") throw error;
    console.error(`no screenshot for ${code}`); return null;
  }
  return output;
}

function candidates(file) {
  const fetched = read(file);
  const out = [];
  for (const [handle, rows] of Object.entries(fetched)) {
    if (!SOURCES[handle]) fail(`unknown source ${handle}`);
    // compact input: each post is [id, createdUtc, likes, comments, shortcode, owner username]
    const posts = rows.map(([id, createdUtc, likes, comments, code, owner]) => ({ id, createdUtc, likes, comments, code, owner }));
    // engagement per minute of age, compared with this channel's other recent posts
    const rate = p => ((p.likes || 0) + 3 * (p.comments || 0)) / Math.max(5, (now - p.createdUtc) / 60);
    const typical = median(posts.filter(fresh).map(rate));
    for (const p of posts) {
      if (!p.id || !p.createdUtc || !fresh(p)) continue;
      const known = state.posts[p.id];
      const rising = typical > 0 && rate(p) > 1.5 * typical;
      // a post is only used if Instagram lists the channel itself as its owner
      if (String(p.owner || "").toLowerCase() !== handle || !p.code) continue;
      if (known) { known.rising ||= rising; known.code ||= p.code; if (known.status !== "unjudged") continue; }
      else state.posts[p.id] = { source: handle, createdUtc: p.createdUtc, code: p.code, rising, status: "unjudged" };
      out.push({ id: p.id, source: handle, ageMinutes: Math.round((now - p.createdUtc) / 60) });
    }
  }
  for (const [id, p] of Object.entries(state.posts)) if (now - p.createdUtc > 3 * DAY) delete state.posts[id];
  save();
  const recent = [...new Set(Object.values(state.posts).filter(p => p.story && now - p.createdUtc < DAY).sort((a, b) => b.createdUtc - a.createdUtc).map(p => p.story))].slice(0, 80);
  console.log(JSON.stringify({ judge: out, knownStories: recent }, null, 1));
}

async function choose(file) {
  for (const j of read(file)) {
    // in tolerant mode a faulty judgement is left for the next run instead of stopping this one
    const reject = message => { if (process.env.TOLERANT !== "1") fail(message); console.error(message); };
    const post = state.posts[j.id];
    if (!post || ["published", "publishing", "failed"].includes(post.status)) continue;
    if (j.skip) { Object.assign(post, { status: "skipped", reason: String(j.skip), story: j.story }); continue; }
    if (!j.story || !Array.isArray(j.head) || !j.scene || !j.caption) { reject(`judgement ${j.id} needs story, scene, head and caption`); continue; }
    const tags = (Array.isArray(j.tags) ? j.tags : []).map(t => String(t).replace(/[\[\]#,\n]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
    if (new Set(tags.map(t => t.toLowerCase())).size !== 5 || tags.length !== 5) { reject(`judgement ${j.id} needs exactly 5 different tags`); continue; }
    const sub = String(j.sub || "").replace(/\s+/g, " ").trim();
    if (!sub || sub.length > 55) { reject(`judgement ${j.id} needs a sub line of at most 55 characters`); continue; }
    if (!Number.isInteger(j.appeal) || j.appeal < 0 || j.appeal > 3) { reject(`judgement ${j.id} needs appeal from 0 to 3`); continue; }
    // the caption must stay under the limit and must not name the channel it came from; the source lives only in the log
    const brief = String(j.caption).split("\n").filter(line => !/^\s*source\s*:|follow\s+@/i.test(line)).join("\n").trim();
    if (!brief || [...brief].length > LIMITS.captionChars) { reject(`judgement ${j.id} needs a caption of at most ${LIMITS.captionChars} characters`); continue; }
    const channel = SOURCES[post.source];
    if (channel && [brief, ...tags, ...j.head, sub].some(text => String(text).toLowerCase().includes(channel.toLowerCase()))) { reject(`judgement ${j.id} names the source channel`); continue; }
    Object.assign(post, { status: "waiting", appeal: j.appeal, story: j.story, scene: j.scene, head: j.head, sub, photo: typeof j.photo === "string" ? j.photo.slice(0, 60) : "", caption: j.caption, tags, urgent: !!j.urgent,
      flags: Object.keys(POINTS).filter(k => k !== "rising" && k !== "bothChannels" && j[k] === true) });
  }
  const day = lastDay();
  const done = new Set([...state.published.filter(p => now - p.at < 2 * DAY), ...Object.values(state.posts).filter(p => p.status === "publishing")].map(p => p.story));
  const quiet = istHour() >= LIMITS.quietFrom || istHour() < LIMITS.quietTo;
  const gapOpen = day.every(p => now - p.at >= LIMITS.gapMinutes * 60);
  const cinema = day.filter(p => p.scene === "cinema").length;
  const sources = story => new Set(Object.values(state.posts).filter(p => p.story === story).map(p => p.source));
  // a story one channel's judgement ruled out stays out for both
  const blocked = new Set(Object.values(state.posts).filter(p => p.status === "skipped" && p.story).map(p => p.story));

  const history = [...state.published].sort((a, b) => b.at - a.at);
  const recentSources = history.slice(0, LIMITS.restPosts).map(p => p.source);
  const lastUsed = source => history.find(p => p.source === source)?.at || 0;

  const eligible = Object.entries(state.posts)
    .filter(([, p]) => p.status === "waiting" && p.tags && p.sub && fresh(p) && !done.has(p.story) && !blocked.has(p.story))
    .map(([id, p]) => {
      const flags = [...p.flags, ...(p.rising ? ["rising"] : []), ...(sources(p.story).size > 1 ? ["bothChannels"] : [])];
      return { id, ...p, score: flags.reduce((sum, f) => sum + POINTS[f], 0) + (p.appeal || 0) * LIMITS.appealPoints, why: [...flags, `appeal ${p.appeal}`] };
    })
    .filter(p => p.score >= LIMITS.minScore)
    .filter(p => !sensitive(p.head, p.sub, p.caption, p.tags))
    .filter(p => !unattributed(p.head, p.sub, p.caption))
    .filter(p => !(state.log || []).some(r => now - r.at < DAY && sameStory(p.head.join(" "), r.headline)))
    // routine items are left out however they score; urgent alerts always qualify
    .filter(p => p.urgent || p.appeal >= LIMITS.minAppeal)
    .filter(p => p.urgent || (!quiet && gapOpen && now - p.createdUtc >= LIMITS.waitMinutes * 60))
    .filter(p => p.scene !== "cinema" || cinema < LIMITS.cinemaPerDay)
    // channels take turns: those behind the last few posts wait while any other channel has an eligible story
    .map(p => ({ ...p, resting: recentSources.includes(p.source), lastUsed: lastUsed(p.source) }))
    .sort((a, b) => b.urgent - a.urgent || b.appeal - a.appeal || a.resting - b.resting || b.score - a.score || a.lastUsed - b.lastUsed || b.createdUtc - a.createdUtc);

  const stuck = Object.keys(state.posts).filter(id => state.posts[id].status === "publishing");
  const none = reason => { save(); console.log(JSON.stringify({ pick: null, reason })); };
  const busy = stuck.find(id => now - (state.posts[id].publishingAt || 0) < 10 * 60);
  if (busy) return none(`another run is publishing post ${busy} right now; stop without publishing and do not record anything for it`);
  if (stuck.length) return none(`post ${stuck[0]} has an unconfirmed publish; check the account, then record published or failed`);
  if (day.length >= LIMITS.perDay) return none("daily limit reached");

  mkdirSync(join(here, "queue"), { recursive: true });
  for (const p of eligible) {
    const storyFile = join(here, "queue", `${p.id}.json`), image = join(here, "queue", `${p.id}.jpg`);
    // the follow line on the card changes with every post; urgent alerts get a plain one
    const lines = read(join(here, "follow-lines.json"))[p.urgent ? "urgent" : "rotate"];
    const follow = lines[(state.log?.length || 0) % lines.length];
    // a free-licence photo of the story's subject; without one the card shows the news alone
    let photo = "", credit = "", photoPage = "";
    if (p.photo && process.env.NO_PHOTOS !== "1") {
      try {
        const found = await findPhoto(p.photo, join(here, "queue"), p.id);
        if (found) ({ file: photo, credit, page: photoPage } = found);
      } catch (error) { console.error(`photo: ${error.message}`); }
    }
    writeFileSync(storyFile, JSON.stringify({ scene: p.scene, head: p.head, sub: p.sub, follow, photo: photo ? pathToFileURL(photo).href : "", credit }, null, 1));
    // captions name no source channel; the source is kept only in the log
    const body = p.caption.split("\n").filter(line => !/^\s*source\s*:|follow\s+@|^\s*\[.*\]\s*$/i.test(line)).join("\n").trim();
    const caption = `${body}\n\n[${p.tags.join(", ")}]\n\n${FOLLOW[(state.log?.length || 0) % FOLLOW.length]}`;
    try {
      execFileSync("node", [join(here, "render.mjs"), storyFile, image], { stdio: "pipe" });
      state.posts[p.id].proof = proof(p.code, p.source);
    }
    catch (error) { Object.assign(state.posts[p.id], { status: "failed", reason: String(error.stderr || error.message).trim() }); continue; }
    Object.assign(state.posts[p.id], { caption, photoPage, credit });
    const publishing = config().publishing === true;
    let imageUrl;
    if (publishing) {
      try {
        imageUrl = await host(image);
        if (state.posts[p.id].proof) state.posts[p.id].proofUrl = await host(state.posts[p.id].proof);
      } catch (error) { return none(error.message); }
      // marked before publishing so an interrupted run can never post the same story twice
      Object.assign(state.posts[p.id], { status: "publishing", publishingAt: now });
    }
    save();
    console.log(JSON.stringify({ pick: { id: p.id, image, imageUrl, caption, source: SOURCES[p.source], sourceUrl: postUrl(p.code), score: p.score, why: p.why }, publishing }, null, 1));
    return;
  }
  none(quiet ? "quiet hours" : gapOpen ? "nothing eligible yet" : "waiting for the gap between posts");
}

function published(id, mediaId, permalink) {
  const p = state.posts[id];
  if (!p || !mediaId || !/^https:\/\/www\.instagram\.com\//.test(permalink || "")) fail("usage: published <postId> <mediaId> <permalink>");
  if (p.status === "published") return console.log("already recorded");
  p.status = "published";
  state.published = [...state.published.filter(x => now - x.at < 3 * DAY), { id, mediaId, story: p.story, source: p.source, scene: p.scene, at: now }];
  state.log ||= [];
  state.log.push({ number: state.log.length + 1, at: now, headline: p.head.join(" "), caption: p.caption, source: SOURCES[p.source], sourceUrl: postUrl(p.code), proofUrl: p.proofUrl || "", permalink, synced: false });
  save(); console.log(`recorded as post ${state.log.length}; ${lastDay().length} posts in the last 24 hours`);
}

// Cells are text; a leading = + - @ would otherwise be read as a formula.
const cell = value => /^[=+\-@]/.test(value) ? `'${value}` : value;

function sheet() {
  const rows = (state.log || []).filter(r => !r.synced);
  const when = at => new Date(at * 1000).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const image = url => /^https:\/\/res\.cloudinary\.com\/[^"]+$/.test(url) ? `=IMAGE("${url}")` : "";
  console.log(JSON.stringify({ ...config().sheet, numbers: rows.map(r => r.number),
    values: rows.map(r => [r.number, cell(r.headline), cell(r.caption), cell(r.source), r.sourceUrl, image(r.proofUrl), r.proofUrl, r.permalink, when(r.at)]) }));
}

function synced(...numbers) {
  for (const r of state.log || []) if (numbers.map(Number).includes(r.number)) r.synced = true;
  save(); console.log("sheet rows marked");
}

function failed(id, reason) {
  const p = state.posts[id];
  if (!p || !reason) fail("usage: failed <postId> <reason>");
  Object.assign(p, { status: "failed", reason }); save(); console.log("recorded failure");
}

const [command, ...args] = process.argv.slice(2);
const commands = { next, candidates, choose, upload, published, failed, sheet, synced };
if (!commands[command]) fail(`commands: ${Object.keys(commands).join(", ")}`);
try { await commands[command](...args); } catch (error) { fail(error.message); }

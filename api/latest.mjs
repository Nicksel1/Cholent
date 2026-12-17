// Vercel version of /api/latest (the Netlify one is netlify/functions/latest.mjs; they work the same).
// Newest videos from the YouTube channel feed. Videos hidden in the admin page, and videos of spots
// marked Closed, are left out.
import { createRequire } from "node:module";
import { readData, lastMark, setMark, hasStore } from "../lib/vercel-store.mjs";
const core = createRequire(import.meta.url)("../lib/latest-core.js");

const siteSpots = (req) => fetch(`https://${req.headers["x-forwarded-host"] || req.headers.host}/data/spots.json`).then((r) => r.json()).catch(() => null);

async function offSite(d, spots) {
  const closed = Object.entries(d.edits || {}).filter(([, f]) => f.closed).map(([id]) => id);
  const out = new Set(d.videos || []);
  if (closed.length && spots) spots.filter((s) => closed.includes(s.id) && s.video).forEach((s) => out.add(s.video));
  return out;
}

// A new video with a rating and a location that isn't a location on the site yet: rebuild, so it becomes one
// (scripts/auto-spots.mjs). At most once every 6 hours.
async function rebuildForNewReviews(list, spots) {
  const hook = process.env.BUILD_HOOK_URL;
  if (!hook || !spots || !hasStore()) return;
  const onSite = new Set(spots.map((s) => s.video).filter(Boolean));
  if (!list.some((v) => v.score != null && v.place && !onSite.has(v.id))) return;
  if (Date.now() - (await lastMark("autoBuild")) < 6 * 3600e3) return;
  await setMark("autoBuild");
  await fetch(hook, { method: "POST" }).catch(() => {});
}

export default async function handler(req, res) {
  let status = 200, body = {}; const headers = { "Content-Type": "application/json" };
  await core({}, { setHeader: (k, v) => (headers[k] = v), status(s) { status = s; return this; }, json(o) { body = o; } });
  const spots = await siteSpots(req);
  let skip = new Set();
  try { if (hasStore()) skip = await offSite(await readData(), spots); } catch (_) {}
  if (skip.size && body.list) {
    body.list = body.list.filter((v) => !skip.has(v.id));
    if (skip.has(body.id)) { const next = body.list[0]; body = next ? { ...next, list: body.list } : { id: null, list: body.list }; }
  }
  try { await rebuildForNewReviews(body.list || [], spots); } catch (_) {}
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.status(status).send(JSON.stringify(body));
}

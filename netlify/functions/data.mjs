// Netlify version of the admin data API. Storage is Netlify Blobs (built in, nothing to set up).
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

const EMPTY = { added: [], edits: {}, hidden: [], videos: [] }; // videos: YouTube ids hidden from the website
const store = () => getStore({ name: "cholent-chill", consistency: "strong" });
const hash = (code, salt) => crypto.scryptSync(String(code), salt, 32).toString("hex");
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Passcode: whatever was set in the admin page. Before that, the ADMIN_CODE setting on Netlify if there is one.
async function auth(s) { return (await s.get("auth", { type: "json" })) || null; }
async function codeOk(s, code) {
  if (!code) return false;
  const a = await auth(s);
  if (a?.hash) { const h = hash(code, a.salt); return h.length === a.hash.length && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(a.hash)); }
  const env = process.env.ADMIN_CODE;
  return !!env && String(code) === env;
}
async function setCode(s, code) {
  const salt = crypto.randomBytes(16).toString("hex");
  await s.setJSON("auth", { salt, hash: hash(code, salt), changed: new Date().toISOString() });
}

const clean = (v, n = 160) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, n);
const DAYS = ["Thursday", "Thu & Fri", "Wed-Fri", "All Week"];
function fields(b) {
  const o = {}, has = (k) => Object.prototype.hasOwnProperty.call(b, k);
  if (has("name")) o.name = clean(b.name, 80);
  if (has("nameEn")) o.nameEn = clean(b.nameEn, 80);
  if (has("city")) o.city = clean(b.city, 60);
  if (has("address")) o.address = clean(b.address);
  if (has("days")) o.days = DAYS.includes(b.days) ? b.days : "Thursday";
  if (has("kosher")) o.kosher = clean(b.kosher, 100);
  if (has("phone")) o.phone = clean(b.phone, 20).replace(/[^\d+\-\s]/g, "");
  if (has("lat")) { const n = Number(b.lat); o.lat = Number.isFinite(n) && n ? n : null; }
  if (has("lng")) { const n = Number(b.lng); o.lng = Number.isFinite(n) && n ? n : null; }
  if (has("placeId")) o.placeId = clean(b.placeId, 80);
  if (has("score")) { const n = Number(b.score); o.score = b.score !== "" && b.score !== null && Number.isFinite(n) && n > 0 && n <= 10 ? Math.round(n * 10) / 10 : null; }
  if (has("verdict")) o.verdict = clean(b.verdict, 240);
  if (has("video")) o.video = (/(?:v=|shorts\/|youtu\.be\/|embed\/)([\w-]{11})/.exec(clean(b.video, 200)) || /^([\w-]{11})$/.exec(clean(b.video, 20)) || [])[1] || "";
  if (has("ep")) o.ep = clean(b.ep, 30);
  if (has("price")) o.price = clean(b.price, 80);
  if (has("closed")) o.closed = b.closed === true || b.closed === "true" || b.closed === "on";
  return o;
}

async function rebuild() {
  const hook = process.env.BUILD_HOOK_URL;
  if (!hook) return;
  try { await fetch(hook, { method: "POST" }); } catch (_) {}
}

export default async (req) => {
  try {
    const s = store();
    if (req.method === "GET") return json({ ...EMPTY, ...((await s.get("data", { type: "json" })) || {}) });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    const b = await req.json().catch(() => ({}));
    // First visit, nothing set yet: the admin page asks him to create a passcode.
    if (b.action === "status") return json({ setup: !(await auth(s)) && !process.env.ADMIN_CODE });
    if (b.action === "setup") {
      if ((await auth(s)) || process.env.ADMIN_CODE) return json({ error: "Already set up" }, 400);
      const n = String(b.newCode || "");
      if (n.length < 4 || n.length > 64) return json({ error: "Use at least 4 characters" }, 400);
      await setCode(s, n);
      return json({ ok: true });
    }
    if (!(await codeOk(s, b.code))) { await new Promise((r) => setTimeout(r, 900)); return json({ error: "Wrong code" }, 401); }
    if (b.action === "check") return json({ ok: true });
    // Stats tab in Admin: the Umami share link, kept in Netlify (UMAMI_SHARE_URL) so only Admin can see it.
    if (b.action === "stats") return json({ url: /^https:\/\//.test(process.env.UMAMI_SHARE_URL || "") ? process.env.UMAMI_SHARE_URL : "" });
    if (b.action === "passcode") {
      const n = String(b.newCode || "");
      if (n.length < 4 || n.length > 64) return json({ error: "Use at least 4 characters" }, 400);
      await setCode(s, n);
      return json({ ok: true });
    }
    const d = { ...EMPTY, ...((await s.get("data", { type: "json" })) || {}) };
    const id = clean(b.id, 80), f = fields(b.fields || {});
    if (b.action === "add") {
      if (!f.name || !f.city) return json({ error: "Name and city are required" }, 400);
      d.added.push({ id: "x" + Date.now().toString(36), days: "Thursday", ...f, added: new Date().toISOString() });
    } else if (b.action === "update") {
      if (!id) return json({ error: "Missing location" }, 400);
      if ("name" in f && !f.name) delete f.name;
      if ("city" in f && !f.city) delete f.city;
      const own = d.added.find((x) => x.id === id);
      if (own) Object.assign(own, f); else d.edits[id] = { ...(d.edits[id] || {}), ...f };
    } else if (b.action === "remove") {
      if (d.added.some((x) => x.id === id)) d.added = d.added.filter((x) => x.id !== id);
      else if (id && !d.hidden.includes(id)) d.hidden.push(id);
    } else if (b.action === "restore") {
      d.hidden = d.hidden.filter((x) => x !== id);
    } else if (b.action === "sync") {
      // "Update from YouTube now": rebuild, which re-reads the channel and adds new rated videos as locations.
      if (!process.env.BUILD_HOOK_URL) return json({ error: "BUILD_HOOK_URL isn't set in Netlify yet" }, 400);
      await rebuild();
      return json({ ok: true, data: d });
    } else if (b.action === "hideVideo" || b.action === "showVideo") {
      const v = (/(?:v=|shorts\/|youtu\.be\/|embed\/)([\w-]{11})/.exec(clean(b.video, 200)) || /^([\w-]{11})$/.exec(clean(b.video, 20)) || [])[1];
      if (!v) return json({ error: "That doesn't look like a YouTube link" }, 400);
      d.videos = (d.videos || []).filter((x) => x !== v);
      if (b.action === "hideVideo") d.videos.unshift(v);
    } else return json({ error: "Unknown action" }, 400);
    await s.setJSON("data", d);
    // Closing a spot or hiding a video changes "This week's episode", Top rated and the map, which are built
    // into the pages. Ask Netlify to rebuild so it's fully applied in about a minute.
    if (b.action === "hideVideo" || b.action === "showVideo" || "closed" in f) await rebuild();
    return json({ ok: true, data: d });
  } catch (e) {
    return json({ error: "Something went wrong. Try again." }, 500);
  }
};
export const config = { path: "/api/data" };

// Vercel storage for the admin data (Vercel Blob). Used by api/data.mjs, api/latest.mjs and the build.
// Each save is a new file (data/<time>.json) and reads take the newest, so a quick second change never
// sees a cached older copy. The last 5 copies are kept.
import { put, list, del } from "@vercel/blob";
import SEED from "./admin-seed.mjs";

export const EMPTY = { added: [], edits: {}, hidden: [], videos: [] };
const NETLIFY_DATA = "https://cholent.netlify.app/api/data";
export const hasStore = () => !!process.env.BLOB_READ_WRITE_TOKEN;

async function versions(prefix) {
  const { blobs } = await list({ prefix, limit: 1000 });
  return blobs.sort((x, y) => (x.pathname < y.pathname ? 1 : -1));
}
export async function readJson(name, fallback) {
  const v = await versions(name + "/");
  if (!v.length) return fallback;
  const r = await fetch(v[0].url + "?v=" + Date.now(), { cache: "no-store" });
  return r.ok ? r.json() : fallback;
}
export async function writeJson(name, data) {
  await put(`${name}/${String(Date.now()).padStart(15, "0")}.json`, JSON.stringify(data), { access: "public", addRandomSuffix: false, contentType: "application/json" });
  const old = (await versions(name + "/")).slice(5);
  if (old.length) await del(old.map((x) => x.url)).catch(() => {});
}

// The admin data. The very first time (empty store) it's copied from the Netlify site, so every location
// added, edit, closed spot and hidden video comes along. If Netlify can't be reached, the copy saved in
// lib/admin-seed.mjs is used. After that, Vercel's own copy is the only one used.
export async function readData() {
  const d = await readJson("data", null);
  if (d) return { ...EMPTY, ...d };
  let first = null;
  try {
    const r = await fetch(NETLIFY_DATA, { signal: AbortSignal.timeout(8000) });
    const j = r.ok ? await r.json() : null;
    if (j && Array.isArray(j.added) && j.edits && typeof j.edits === "object") first = j;
  } catch (_) {}
  first = { ...EMPTY, ...(first || SEED) };
  await writeJson("data", first);
  return first;
}

// Small timestamps (like "last automatic rebuild") kept in the file name, so no download is needed.
export async function lastMark(name) {
  const v = await versions("mark/" + name + "/");
  return v.length ? Number(v[0].pathname.split("/").pop().replace(".txt", "")) : 0;
}
export async function setMark(name) {
  await put(`mark/${name}/${String(Date.now()).padStart(15, "0")}.txt`, "1", { access: "public", addRandomSuffix: false, contentType: "text/plain" });
  const old = (await versions("mark/" + name + "/")).slice(2);
  if (old.length) await del(old.map((x) => x.url)).catch(() => {});
}

// Rebuilds the site once a week (Thursdays 12:00 UTC, set in vercel.json "crons"), so it re-reads the
// YouTube channel and picks up anything edited on YouTube that week. Same as netlify/functions/weekly-rebuild.mjs.
// Needs BUILD_HOOK_URL = a Deploy Hook from Vercel (Project → Settings → Git → Deploy Hooks).
export default async function handler(req, res) {
  // Vercel's scheduler sends "Bearer <CRON_SECRET>" when CRON_SECRET is set; then nobody else can trigger it.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) return res.status(401).send("unauthorized");
  const hook = process.env.BUILD_HOOK_URL;
  if (!hook) { console.log("BUILD_HOOK_URL is not set, skipping the weekly rebuild."); return res.status(200).send("not set"); }
  const r = await fetch(hook, { method: "POST" });
  console.log("Weekly rebuild requested:", r.status);
  res.status(200).send("ok");
}

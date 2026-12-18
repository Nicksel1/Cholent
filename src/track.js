// Click and search counting for the Stats tab in Admin (Umami: anonymous, no cookies).
// Only runs when Umami is set up (UMAMI_WEBSITE_ID in Netlify). Each event also records the page it happened on.
(() => {
  const track = (name, data) => { try { window.umami && window.umami.track(name, data); } catch (_) {} };
  const spot = () => (document.querySelector("h1")?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const SOCIAL = [["instagram.com", "Instagram"], ["ig.me", "Instagram DM"], ["youtube.com", "YouTube"], ["youtu.be", "YouTube"], ["facebook.com", "Facebook"], ["whatsapp.com", "WhatsApp"], ["wa.me", "WhatsApp"]];
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("a,button");
    if (!el) return;
    const href = el.getAttribute("href") || "";
    const where = location.pathname.startsWith("/spots/") ? { spot: spot() } : { page: location.pathname };
    if (el.dataset.yt) return track("Play video", { video: el.dataset.yt, ...where });
    if (el.dataset.share !== undefined) return track("Share", { what: el.dataset.share, ...where });
    if (el.dataset.f) return track("Filter", { filter: el.dataset.f });
    if (/waze\.com/.test(href)) return track("Waze", where);
    if (/google\.[a-z.]+\/maps|maps\.google|goo\.gl\/maps/.test(href)) return track("Google Maps", where);
    if (href.startsWith("tel:")) return track("Call", where);
    if (href.startsWith("mailto:")) return track("Email", where);
    const s = SOCIAL.find(([d]) => href.includes(d));
    if (s) return track(s[1], { page: location.pathname });
    if (/^https?:/.test(href) && !href.includes(location.host)) return track("Outside link", { url: href.slice(0, 200), page: location.pathname });
    if (href.startsWith("/spots/")) return track("Open location", { to: href, from: location.pathname });
  }, true);
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f.matches?.("[data-hsearch]")) { const q = (f.querySelector("input[name=q]")?.value || "").trim().slice(0, 60); if (q) track("Search", { q }); }
    else if (f.id === "add-form") track("Add a location sent", { city: (f.querySelector("[name=city]")?.value || "").slice(0, 40) });
  }, true);
})();

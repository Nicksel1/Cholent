# Cholent & Chill (cholentandchill.com)

Hosted on Netlify. Every push to `main` is a production deploy that costs credits, so the site is published about once a week.

## Workflow
- Work on the `staging` branch. **Never push or merge to `main` unless Nechemiah says "publish".**
- Don't trigger production deploys, upgrade the Netlify plan, buy credits, or change domain/DNS settings.
- Don't change the site's design or content, and never remove listings or admin data, unless he asks.
- Preview locally with `npm run preview` (builds, then serves http://localhost:3000).

## When he says "publish"
1. Run `node scripts/build.mjs` and make sure it builds without errors.
2. Show him a short summary of what changed since the last publish (`git log --oneline origin/main..staging` and `git diff --stat origin/main..staging`).
3. Merge `staging` into `main` and push **once**: `git checkout main && git merge --no-ff staging && git push origin main`, then go back to `staging`.
4. Before publishing, count this month's publishes: `git log origin/main --first-parent --since="$(date +%Y-%m-01)" --oneline | wc -l`. If it's already 4 or more, remind him before going ahead.

## Things that start deploys by themselves (each one costs credits)
- `netlify/functions/latest.mjs`: rebuilds when a new rated YouTube video isn't a location yet (at most every 6 hours). Admin-added/edited and hidden videos are excluded; without that it rebuilt every 6 hours forever.
- `netlify/functions/weekly-rebuild.mjs`: every Thursday 12:00 UTC.
- Admin: marking a spot Closed, hiding/showing a video, and "Update from YouTube now".
- Don't add new automatic deploys without asking him.

## Builds Netlify skips
`scripts/netlify-ignore.sh` (set in `netlify.toml`) skips a build when only notes changed: `*.md`, `.claude/`, `originals/`. Builds from the build hook or "Trigger deploy" always run.

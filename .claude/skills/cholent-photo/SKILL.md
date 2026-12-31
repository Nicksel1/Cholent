---
name: cholent-photo
description: Add a photo to the Cholent & Chill website. Use whenever Nechemiah sends or attaches a photo (a flyer, sign, menu, storefront, or a picture of the food or the place) and wants it on the site, or says things like "add this to the site", "new place", "put this photo on <spot>". A flyer, sign or menu becomes a new location (its details are read from the photo); a food or place photo becomes that location's picture. Can do both from one message.
---

# Add a photo to Cholent & Chill

Nechemiah sends one or more photos. Turn them into site changes, show him exactly what will change, and only after he says yes, put the change on a new branch for him to merge.

## His standing rules (always)

- **Tell him what you're changing before you change anything**, and wait for his OK.
- **Only add.** Never delete or overwrite existing locations, edits or data. If a location already exists, don't add it again.
- The brand is **Cholent & Chill** (never "Chillin'", "Chant", "Cholent and Chilling").
- Every change goes on its own branch `claude/<short-name>`, never `main`. He merges it on GitHub himself.
- A location **with a rating** (he filmed there) keeps its **YouTube thumbnail**. His own photo is only used for locations without a rating.
- Don't paste secrets in chat.

## 1. Look at each photo and decide what it is

- **Flyer / sign / menu / Instagram post with details** → a new location (step 2). If the message also has a food or place photo, that one becomes its picture (step 3).
- **Food, the pot, the counter, the storefront** → a picture for a location (step 3). Work out which location from his message, a sign in the photo, or ask.
- **A flyer only, nothing else**: ask whether the flyer itself should also be the location's picture (usually not; it's text).
- Never use a photo of a person as the main picture without asking.

## 2. New location from a flyer

Read from the photo (Hebrew and English): name, address, city, days and hours, hechsher (kashrut), phone, prices. Don't guess: leave a field empty if it isn't in the photo, and say so.

Get the live data to check for duplicates:

```bash
curl -s https://cholentandchill.com/data/spots.json > /tmp/spots.json   # every location on the site
curl -s https://cholentandchill.com/api/data > /tmp/admin.json         # locations he added in Admin
```

It's a duplicate if any location has the same phone (compare digits only, ignore a leading 0 or +972), the same Google place id, the same name in the same city, or is within ~80 m with a similar name. If it's a duplicate: don't add it; tell him which location it matches and offer to just add the photo to it (step 3) or to fix a detail in Admin.

Find it on Google for the map pin (Google Places text search; the key is the site's public browser key in `scripts/build.mjs`, `GKEY`):

```bash
KEY=$(grep -o 'AIzaSy[A-Za-z0-9_-]*' scripts/build.mjs | head -1)
curl -s -G "https://maps.googleapis.com/maps/api/place/textsearch/json" \
  --data-urlencode "query=<name> <address> <city>" --data-urlencode "language=iw" --data-urlencode "region=il" \
  --data-urlencode "key=$KEY" | python3 -c "import json,sys; [print(r['name'],'|',r['formatted_address'],'|',r['place_id'],'|',r['geometry']['location']) for r in json.load(sys.stdin).get('results',[])[:5]]"
```

Use a result only if it's clearly the same place (name and street match). Otherwise use the street address alone for lat/lng and leave `placeId` empty, and tell him the pin is approximate (he can fix it with the map pin in Admin).

The new entry goes at the **end** of `src/data/listings.json` (add, don't change other entries):

```json
{ "num": <highest num + 1>, "name": "<name as on the flyer, usually Hebrew>", "days": "Thursday",
  "kosher": "<hechsher>", "phone": "<digits, e.g. 0521234567>", "lat": 31.7, "lng": 35.2,
  "address": "<street number, city — in Hebrew like the others>", "placeId": "<or empty string>", "city": "<English city>" }
```

- The file is one line of compact JSON. Append with Python so the other entries stay byte-for-byte the same:
  `d = json.load(open(p)); d.append(entry); open(p, "w").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n")`, then check `git diff --stat` shows only that file changed.
- `days` must be one of: `Thursday` (Thu night only), `Thu & Fri`, `Wed-Fri`, `All Week`.
- `city` is the English name used on the site (e.g. `Jerusalem`, `Bnei Brak`, `Beit Shemesh`, `Modi'in Illit`, `Beitar Illit`). Use one of the existing values in `listings.json` when it fits.
- If the name is Hebrew and has an obvious English spelling, add it to `NAMES_EN` in `src/data/names-en.mjs` (several spellings in one string are fine). That's what makes it findable when someone searches in English.
- Prices aren't a field for unrated locations; mention them to him but don't invent a place for them.

## 3. Picture for a location

Find the location's id: it's the last part of its page address, `cholentandchill.com/spots/<id>/`, and the `id` in `spots.json`. For a location added in step 2, build first (`node scripts/build.mjs`) and read its id from `dist/data/spots.json`.

- If that location **has a rating** (`score` isn't null), tell him it keeps the episode thumbnail (his rule) and don't add the photo unless he says to change the rule.
- If it already has a photo (`src/img/spots/<id>.webp` exists), ask before replacing it.

Prepare the photo (right way up, smaller, saved as WebP, location and camera details removed):

```bash
python3 -I .claude/skills/cholent-photo/prepare_photo.py "<path to the photo>" <id> .
```

The build shows `src/img/spots/<id>.webp` instead of the Google photo: in the list, on the city page, in the map's detail card, and at the top of the location's page.

## 4. Show him, then do it

Before changing any file, send him a short summary:

- **New location:** each field you read from the photo, the city, the days, and whether the map pin is exact (Google match) or approximate.
- **Photo:** which location it goes on, with the link `https://cholentandchill.com/spots/<id>/`.
- Anything you couldn't read or weren't sure about.

End with one plain question, e.g. "Add HaSir HaGadol in Bnei Brak with this photo?" Only continue after he says yes.

Then:

```bash
git fetch origin main && git checkout -B claude/add-<short-name> FETCH_HEAD
# edit listings.json / names-en.mjs, run prepare_photo.py
node scripts/build.mjs        # must build without errors
```

Check in `dist/data/spots.json` that the location count went up by exactly the number added, the new one has the right city and pin, and nothing else changed. If you added a photo, check `dist/spots/<id>/index.html` contains `/img/spots/<id>.webp`. Then commit only the files you changed and push the branch:

```bash
git add src/data/listings.json src/data/names-en.mjs src/img/spots/<id>.webp
git commit -m "Add <name> (<city>) from a photo"
git push -u origin claude/add-<short-name>
```

Give him the merge link `https://github.com/Nicksel1/Cholent/pull/new/claude/add-<short-name>` with: Create pull request → Merge. Netlify puts it live in about 2 minutes.

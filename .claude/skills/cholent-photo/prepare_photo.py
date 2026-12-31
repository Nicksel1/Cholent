"""Turn a photo into the site's format: src/img/spots/<id>.webp

Usage: python3 -I prepare_photo.py <photo> <spot-id> [repo-root]

- Turns it the right way up (phone photos store rotation separately)
- Shrinks it to at most 1600 px on the long side
- Saves it as WebP, without location (GPS) or camera details
"""
import os
import re
import sys

from PIL import Image, ImageOps

src, spot = sys.argv[1], sys.argv[2]
root = sys.argv[3] if len(sys.argv) > 3 else "."
if not re.fullmatch(r"[a-z0-9-]{2,120}", spot):
    sys.exit(f"Not a spot id: {spot!r} (lowercase letters, digits and dashes only)")

im = Image.open(src)
im = ImageOps.exif_transpose(im)  # right way up
im = im.convert("RGB")  # also drops transparency and all metadata
im.thumbnail((1600, 1600))

out_dir = os.path.join(root, "src", "img", "spots")
os.makedirs(out_dir, exist_ok=True)
out = os.path.join(out_dir, spot + ".webp")
im.save(out, "WEBP", quality=80, method=6)
print(f"{out}  {im.width}x{im.height}  {os.path.getsize(out) // 1024} KB")

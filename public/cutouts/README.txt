Drop your transparent PNG cutouts here (no white border needed — it is added automatically at load).

Expected filenames (configured in src/config.js under ASSETS):
- bride-groom.png          (Hero Bride & Groom — center)
- family-back-row.png      (Tier 1 — Back row standing group)
- family-middle-left.png   (Tier 2 — Middle row seated left)
- family-middle-right.png  (Tier 2 — Middle row seated right)
- family-front-left.png    (Tier 3 — Front row sitting at stage edge left)
- family-front-right.png   (Tier 3 — Front row sitting at stage edge right)
- prewedding-couple.png    (Spread 02 test spread couple)

Notes:
- Keep transparent background (RGBA PNG), sharp faces, and full feet/garment hems.
- Extra empty transparent margin around figures is automatically trimmed so feet rest flush on the step.
- Each cutout's real-world height is controlled by its `height` property in `SPREADS` inside src/config.js.

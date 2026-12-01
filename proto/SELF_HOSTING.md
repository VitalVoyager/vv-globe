# Self-hosting the globe imagery (prepared, not launched)

Status on 1 Dec 2026: nothing here is live. The globe still draws its middle and close views from NASA GIBS and the EOX server.
All figures are estimates to check against the real run and Cloudflare's current price page.

## What gets hosted

| File | What | Tile levels | Estimated size |
|---|---|---|---|
| `bluemarble.pmtiles` | NASA Blue Marble, whole world | 0-7 | about 0.3 GB |
| `s2-2016.pmtiles` | Sentinel-2 cloudless 2016 (EOX), land and coasts; open ocean is one shared tile | 0-11 | about 29 GB |
| `blackmarble.pmtiles` | NASA Black Marble 2016 (night view), optional | 0-7 | about 0.3 GB |

Recommended depth: tile level 11. The globe draws tiles one level deeper than its own zoom number, so level 11 is sharp to globe zoom 10
(a view about 40 km across), and the globe's zoom limit would be set to 10.5. Counted from the country shapes in `data/hi.json`:

| Deepest level | Tiles to download | Estimated size (20 KB a land tile) | Download time at 5 a second |
|---|---|---|---|
| 10 (sharp to globe zoom 9) | 378,000 | 7.6 GB | about 21 hours |
| 11 (recommended) | 1,454,000 | 29 GB | about 81 hours |
| 12 (sharp to globe zoom 11) | 5,757,000 | 115 GB | about 13 days |

Level 10 fits inside R2's free 10 GB. The script is resumable, so starting at 10 and extending to 11 later repeats no work.
The script prints the real size when it finishes.

## Step 1: cut the tiles (any computer that can stay on; about 35 GB free disk for level 11)

```
git clone https://github.com/VitalVoyager/vv-globe && cd vv-globe
pip install pmtiles pillow requests
python3 tools/make_tiles.py --plan --max-zoom 11      # prints counts, downloads nothing
python3 tools/make_tiles.py --max-zoom 11 --night     # downloads, then writes the .pmtiles files
```

- It can be stopped (Ctrl-C) and started again with the same command; it never downloads a tile twice.
- It keeps to 5 requests a second on purpose. EOX permits downloading the rendered 2016 tiles; this keeps the load on their free server small.
- Only the 2016 Sentinel-2 layer is used. The 2018 and later layers are non-commercial and must not be swapped in.
- If the EOX server refuses or slows the download, the fallback is EOX's source files on Amazon S3 (bucket `eox-s2maps`, "requester pays"),
  which needs an Amazon account and a one-off transfer charge. That route is not scripted.

## Step 2: Cloudflare R2 (Robert creates the account)

1. Create a Cloudflare account at cloudflare.com. Open **R2 Object Storage** and subscribe to R2 (free tier; Cloudflare asks for a payment card).
2. **Create bucket**: name `vv-globe-tiles`, location Automatic, storage class Standard.
3. Bucket > **Settings > CORS policy > Add**, paste:
```
[{"AllowedOrigins":["https://www.vital-voyager.com","https://vital-voyager.com","https://vv-homepage-staging.webflow.io"],
  "AllowedMethods":["GET","HEAD"],"AllowedHeaders":["Range","If-Match","If-None-Match"],
  "ExposeHeaders":["ETag","Content-Range","Content-Length"],"MaxAgeSeconds":86400}]
```
4. Bucket > **Settings > Public access**. For the staging test: enable the **r2.dev subdomain** and copy its address
   (`https://pub-xxxxxxxx.r2.dev`). Cloudflare rate-limits r2.dev and says it is not for production.
5. For production a **custom domain** is needed (for example `tiles.vital-voyager.com`), and Cloudflare only offers that for a domain whose
   DNS is managed in the same Cloudflare account. **Decision for Robert:** move vital-voyager.com DNS to Cloudflare (free, Webflow keeps working
   with the proxy switched off for the site records), or buy a separate small domain inside Cloudflare for the tiles (a yearly fee).
6. Upload. The dashboard cannot take files this large, so use rclone:
   - R2 > **Manage API tokens > Create token**, permission "Object Read & Write", limited to `vv-globe-tiles`. Note the Access Key ID,
     Secret Access Key and the account's S3 endpoint.
   - `rclone config`: new remote `r2`, type `s3`, provider `Cloudflare`, paste the two keys and the endpoint.
   - `rclone copy bluemarble.pmtiles r2:vv-globe-tiles -P` then the same for `s2-2016.pmtiles` and `blackmarble.pmtiles`
     (add `--s3-chunk-size 100M` for the large one).

## Step 3: point the globe at it (one config line, staging first)

```
window.VV_GLOBE2 = { base: "...", pm: { bm: "https://<address>/bluemarble.pmtiles", s2: "https://<address>/s2-2016.pmtiles",
                                         night: "https://<address>/blackmarble.pmtiles", maxz: 10.5 } };
```
With `pm` set the globe contacts no outside tile service. Check with `?debug`: the "bm" and "s2" lines should show the new address.
This path was tested against a small local file only, not against R2.

## What it costs to run (estimates)

R2: 10 GB storage and 10 million reads a month free; then $0.015 per GB-month and $0.36 per million reads; no egress fee.
Each tile drawn from a PMTiles file is one read. Storage for level 11 is about 30 GB: roughly $0.30 a month after the free 10 GB.

| Visits a month | Typical visit (about 50 outside tiles) | Heavy visit (about 165) |
|---|---|---|
| 100,000 | $0 | about $2 |
| 1,000,000 | about $14 | about $56 |

**Caching caveat to confirm before launch:** Cloudflare's cache does not hold very large single files on the free plan (limit believed to be
512 MB), so reads of a 29 GB PMTiles file would always reach R2 and be billed as above. If traffic makes that matter, the same downloaded
tiles can be uploaded as separate small files instead (`tile-cache/` already holds them), which the cache does hold; that cuts billed reads
by most, at the cost of a slower upload (about 1.5 million files, roughly a one-off $2 to $7 in R2 write charges).
The far view (first screen) stays on the 85 small tiles already bundled with the code and costs nothing either way.

#!/usr/bin/env python3
"""Cuts the globe's imagery into PMTiles files for self-hosting (Cloudflare R2 or any static host).

It makes up to three files:
  bluemarble.pmtiles   NASA Blue Marble (shaded relief and bathymetry), tile levels 0-7, whole world
  s2-2016.pmtiles      Sentinel-2 cloudless 2016 by EOX, tile levels 0-MAX; every land tile is real,
                       open-ocean tiles above level 7 all point at one shared flat-ocean tile
  blackmarble.pmtiles  NASA Black Marble 2016 (night lights), tile levels 0-7 (only with --night)

Sources, both of which allow this:
  NASA GIBS    no restrictions on use; credit asked (earthdata.nasa.gov data use policy)
  EOX s2maps   Sentinel-2 cloudless 2016 is CC BY 4.0. EOX: "You may also download the data either as rendered
               tiles from these services or as source GeoTIFFs" (eox.at, Aug 2017). ONLY the 2016 layer is used;
               2018 and later are non-commercial and must not be substituted.
Credit to keep on the page: "Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH
(Contains modified Copernicus Sentinel data 2016 & 2017)" and "NASA Blue Marble, NASA GIBS".

It is deliberately slow and polite to the source servers (a few requests a second), keeps every downloaded
tile in a folder so it can be stopped and restarted at any time, and never re-downloads a tile it has.

Usage
  pip install pmtiles pillow requests
  python3 tools/make_tiles.py --plan                     # counts and size estimate only, downloads nothing
  python3 tools/make_tiles.py --max-zoom 11              # download (resumable), then write the .pmtiles files
  python3 tools/make_tiles.py --max-zoom 11 --pack-only  # rebuild the .pmtiles from the folder, no downloads

"Tile level" here is the level in the tile address. The globe draws 256-pixel tiles one level deeper than its
own zoom number, so tile level 11 is sharp up to globe zoom 10, level 12 up to globe zoom 11.
"""
import argparse, hashlib, json, math, os, sys, threading, time
from concurrent.futures import ThreadPoolExecutor

BM = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'
S2 = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'   # the 2016 layer
NIGHT = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
UA = 'VitalVoyager-tile-archiver/1.0 (one-off archive for self-hosting; contact via vital-voyager.com)'
MASKZ = 10        # the land mask is drawn at this level (1024 x 1024 cells)

ap = argparse.ArgumentParser()
ap.add_argument('--max-zoom', type=int, default=11, help='deepest Sentinel-2 tile level (default 11)')
ap.add_argument('--bm-max', type=int, default=7)
ap.add_argument('--cache', default='tile-cache', help='folder for downloaded tiles (resumable)')
ap.add_argument('--out', default='.', help='folder for the .pmtiles files')
ap.add_argument('--rate', type=float, default=5.0, help='requests per second, all sources together')
ap.add_argument('--workers', type=int, default=4)
ap.add_argument('--borders', default='data/hi.json', help='country shapes used to tell land from open ocean')
ap.add_argument('--night', action='store_true')
ap.add_argument('--full', type=int, default=7, help='every tile is kept up to this level; above it only tiles that touch land (default 7)')
ap.add_argument('--plan', action='store_true')
ap.add_argument('--pack-only', action='store_true')
ap.add_argument('--bm-url', default=BM); ap.add_argument('--s2-url', default=S2); ap.add_argument('--night-url', default=NIGHT)
A = ap.parse_args()
FULL = A.full


# ---- which tiles touch land ----
def land_mask():
    from PIL import Image, ImageDraw, ImageFilter
    n = 2 ** MASKZ
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    def px(lon, lat):
        lat = max(-85.0511, min(85.0511, lat))
        x = (lon + 180) / 360 * n
        y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
        return (x, y)
    feats = json.load(open(A.borders))
    for f in feats:
        g = f.get('geometry') or {}
        polys = [g['coordinates']] if g.get('type') == 'Polygon' else (g.get('coordinates') or [])
        for poly in polys:
            ring = [px(p[0], p[1]) for p in poly[0]]
            if len(ring) > 2:
                d.polygon(ring, fill=255); d.line(ring + [ring[0]], fill=255, width=2)
    # Small islands that are dots on the globe have no shape in the file: mark a block around each destination point.
    try:
        for dd in json.load(open(os.path.join(os.path.dirname(A.borders), 'destinations.json')))['dest']:
            if dd.get('c') and not dd.get('poly'):
                x, y = px(dd['c'][1], dd['c'][0]); d.rectangle([x - 4, y - 4, x + 4, y + 4], fill=255)
    except Exception as e:
        print('note: destination points not added to the land mask:', e)
    im = im.filter(ImageFilter.MaxFilter(5))      # two cells of margin so coasts and near-shore water stay real
    return im


def is_land(mask, z, x, y):
    if z <= FULL: return True
    if z <= MASKZ:
        k = 2 ** (MASKZ - z); box = (x * k, y * k, x * k + k, y * k + k)
        return mask.crop(box).getbbox() is not None
    k = 2 ** (z - MASKZ)
    return mask.getpixel((x // k, y // k)) > 0


def tiles_for(mask, zmin, zmax, land_only_above=FULL):
    for z in range(zmin, zmax + 1):
        n = 2 ** z
        for x in range(n):
            for y in range(n):
                if z <= land_only_above or is_land(mask, z, x, y):
                    yield (z, x, y)


# ---- polite, resumable download ----
_lock = threading.Lock(); _next = [0.0]
def _wait():
    with _lock:
        now = time.time(); t = max(now, _next[0]); _next[0] = t + 1.0 / A.rate
    time.sleep(max(0, t - now))

def path(kind, z, x, y, ext): return os.path.join(A.cache, kind, str(z), str(x), '%d.%s' % (y, ext))

def fetch(job):
    import requests
    kind, url, ext, z, x, y = job
    p = path(kind, z, x, y, ext)
    if os.path.exists(p) and os.path.getsize(p) > 0: return 0
    os.makedirs(os.path.dirname(p), exist_ok=True)
    for attempt in range(6):
        _wait()
        try:
            r = requests.get(url.format(z=z, x=x, y=y), headers={'User-Agent': UA}, timeout=40)
            if r.status_code == 200 and r.content:
                with open(p + '.part', 'wb') as f: f.write(r.content)
                os.replace(p + '.part', p); return len(r.content)
            if r.status_code in (404, 204): open(p + '.missing', 'w').close(); return 0
            if r.status_code in (429, 503): time.sleep(30 * (attempt + 1))     # the server asked us to slow down
        except Exception:
            time.sleep(5 * (attempt + 1))
    return -1

def download(kind, url, ext, tiles):
    jobs = [(kind, url, ext, z, x, y) for (z, x, y) in tiles
            if not os.path.exists(path(kind, z, x, y, ext)) and not os.path.exists(path(kind, z, x, y, ext) + '.missing')]
    print('%s: %d tiles to fetch, about %.1f hours at %.0f a second' % (kind, len(jobs), len(jobs) / A.rate / 3600, A.rate))
    done = fail = got = 0; t0 = time.time()
    with ThreadPoolExecutor(A.workers) as ex:
        for n in ex.map(fetch, jobs):
            done += 1
            if n < 0: fail += 1
            else: got += n
            if done % 2000 == 0:
                print('  %s %d/%d  %.1f GB  %d failed  %.1f h left' % (kind, done, len(jobs), got / 1e9, fail, (len(jobs) - done) / max(1e-9, done / (time.time() - t0)) / 3600), flush=True)
    if fail: print('  %d tiles failed; run the same command again to retry them' % fail)
    return fail


# ---- write the PMTiles files ----
def pack(kind, ext, fname, zmin, zmax, mask, ocean_fill, name, attribution):
    from pmtiles.writer import Writer
    from pmtiles.tile import zxy_to_tileid, TileType, Compression
    ocean = None
    if ocean_fill:
        # One real open-ocean tile (mid-Pacific) stands in for every open-ocean tile above level FULL.
        z = FULL; n = 2 ** z; ox, oy = int((-140 + 180) / 360 * n), int(n / 2 + n * 0.06)
        p = path(kind, z, ox, oy, ext)
        if os.path.exists(p): ocean = open(p, 'rb').read()
    ids = []
    for z in range(zmin, zmax + 1):
        n = 2 ** z
        for x in range(n):
            for y in range(n):
                land = z <= FULL or is_land(mask, z, x, y)
                if land or ocean: ids.append((zxy_to_tileid(z, x, y), z, x, y, land))
    ids.sort()
    out = os.path.join(A.out, fname); missing = 0; total = 0
    with open(out, 'wb') as f:
        w = Writer(f)
        for tid, z, x, y, land in ids:
            data = None
            if land:
                p = path(kind, z, x, y, ext)
                if os.path.exists(p): data = open(p, 'rb').read()
                else: missing += 1
            if data is None: data = ocean
            if data: w.write_tile(tid, data); total += 1
        w.finalize({'tile_type': TileType.PNG if ext == 'png' else TileType.JPEG, 'tile_compression': Compression.NONE,
                    'min_lon_e7': -1800000000, 'min_lat_e7': -850511290, 'max_lon_e7': 1800000000, 'max_lat_e7': 850511290,
                    'center_zoom': 2, 'center_lon_e7': 0, 'center_lat_e7': 0},
                   {'name': name, 'attribution': attribution, 'type': 'baselayer', 'format': ext})
    print('%s: %d tiles addressed, %d land tiles not downloaded yet, %.2f GB' % (out, total, missing, os.path.getsize(out) / 1e9))


def main():
    mask = land_mask()
    bm = list(tiles_for(mask, 0, A.bm_max, land_only_above=99))
    s2 = list(tiles_for(mask, 0, A.max_zoom))
    if A.plan:
        per = {}
        for z, x, y in s2: per[z] = per.get(z, 0) + 1
        print('Blue Marble: %d tiles (levels 0-%d), about %.2f GB at 15 KB a tile' % (len(bm), A.bm_max, len(bm) * 15e3 / 1e9))
        print('Sentinel-2 2016 tiles to download, by level:')
        tot = 0
        for z in sorted(per):
            tot += per[z]
            print('  level %2d: %9d tiles (%.0f%% of the level)   running total %9d   about %6.1f GB at 20 KB a land tile' % (z, per[z], 100.0 * per[z] / 4 ** z, tot, tot * 20e3 / 1e9))
        print('Download time for all of it at %.0f requests a second: about %.0f hours' % (A.rate, (tot + len(bm)) / A.rate / 3600))
        return
    os.makedirs(A.out, exist_ok=True)
    if not A.pack_only:
        download('bm', A.bm_url, 'jpeg', bm)
        if A.night: download('night', A.night_url, 'png', bm)
        download('s2', A.s2_url, 'jpg', s2)
    pack('bm', 'jpeg', 'bluemarble.pmtiles', 0, A.bm_max, mask, False, 'NASA Blue Marble', 'NASA Blue Marble, NASA GIBS')
    if A.night: pack('night', 'png', 'blackmarble.pmtiles', 0, A.bm_max, mask, False, 'NASA Black Marble 2016', 'NASA Black Marble, NASA GIBS')
    pack('s2', 'jpg', 's2-2016.pmtiles', 0, A.max_zoom, mask, True, 'Sentinel-2 cloudless 2016',
         'Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)')

if __name__ == '__main__':
    main()

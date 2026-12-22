#!/usr/bin/env python3
"""Builds every data file and texture in public/ from open sources.

Usage: build_data.py <research dir>   (see CREDITS.md for where each input comes from)
"""
import sys, os, json, csv, math, re, datetime as dt
import numpy as np, cv2
from PIL import Image
from shapely.geometry import Polygon, LineString, box, MultiPolygon, GeometryCollection
from shapely.validation import make_valid
Image.MAX_IMAGE_PIXELS = None
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', 'public')
WHAT = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else {'tex', 'coast', 'launches', 'stars', 'world'}
SITES = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'sites.json')))
R = 6371000.0
M = SRC + '/geo/mpl_toolkits/basemap_data/'

def gshhs(res):
    meta = [l.split() for l in open(M + f'gshhsmeta_{res}.dat')]
    data = np.memmap(M + f'gshhs_{res}.dat', '<f4', 'r')
    for l in meta:
        o, n = int(l[5]) // 4, int(l[6]) // 4
        yield int(l[0]), float(l[1]), float(l[3]), float(l[4]), data[o:o + n].reshape(-1, 2)

# ---------------------------------------------------------------- textures
if 'tex' in WHAT:
    t = OUT + '/tex/'
    day = Image.open(SRC + '/tex/Albedo.jpg').convert('RGB')
    day.save(t + 'day_8k.webp', quality=82, method=6)
    day.resize((4096, 2048), Image.LANCZOS).save(t + 'day_4k.webp', quality=82, method=6)
    n = Image.open(SRC + '/tex/night_lights_modified.png').convert('L')
    n8 = n.resize((8192, 4096), Image.BOX); n8.save(t + 'night_8k.webp', quality=70, method=6)
    n.resize((4096, 2048), Image.BOX).save(t + 'night_4k.webp', quality=74, method=6)
    Image.open(SRC + '/tex/Clouds.png').convert('L').save(t + 'clouds_4k.webp', quality=84, method=6)
    h = Image.open(SRC + '/tex/Bump.jpg').convert('L')
    h.resize((8192, 4096), Image.LANCZOS).save(t + 'height_8k.webp', quality=80, method=6)
    h.resize((4096, 2048), Image.LANCZOS).save(t + 'height_4k.webp', quality=84, method=6)
    Image.open(SRC + '/tex/moon_1024.jpg').convert('L').save(t + 'moon.webp', quality=82)
    # signed distance to the coast, so coastlines stay sharp when the texture is magnified
    W, H = 16384, 8192
    land = np.zeros((H, W), np.uint8)
    for typ, area, s, n_, p in sorted(gshhs('i'), key=lambda x: x[0]):
        if area < 60: continue
        q = np.stack([(p[:, 0] + 180) / 360 * W, (90 - p[:, 1]) / 180 * H], 1)
        col = 255 if typ in (1, 3) else 0
        for sh in (0, W, -W):
            qq = q + [sh, 0]
            if qq[:, 0].max() < 0 or qq[:, 0].min() > W: continue
            cv2.fillPoly(land, [np.round(qq * 16).astype(np.int32)], col, cv2.LINE_8, 4)
    land[int((90 + 78) / 180 * H):] = 255
    a = cv2.distanceTransform(land, cv2.DIST_L2, 5); b = cv2.distanceTransform(255 - land, cv2.DIST_L2, 5)
    sd = np.clip(127.5 + (a - b) * 5.0, 0, 255).astype(np.float32)   # +-25 px at 16k
    del a, b
    s8 = cv2.resize(sd, (8192, 4096), interpolation=cv2.INTER_AREA)
    Image.fromarray(np.round(s8).astype(np.uint8)).save(t + 'coast_8k.webp', lossless=False, quality=90, method=6)
    Image.fromarray(np.round(cv2.resize(sd, (4096, 2048), interpolation=cv2.INTER_AREA)).astype(np.uint8)).save(t + 'coast_4k.webp', quality=92, method=6)

# ---------------------------------------------------------------- coast patches
def enu(site):
    la, lo = math.radians(site['lat']), math.radians(site['lon'])
    U = np.array([math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)])
    E = np.array([-math.sin(lo), math.cos(lo), 0]); N = np.cross(U, E)
    return E, N, U
def project(site, p):
    E, N, U = enu(site); la, lo = np.radians(p[:, 1].astype(float)), np.radians(p[:, 0].astype(float))
    v = np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], 1)
    e, n, u = v @ E, v @ N, v @ U; s = np.hypot(e, n); c = np.arctan2(s, u); k = R * np.where(s > 1e-12, c / np.maximum(s, 1e-12), 1)
    return np.stack([e * k, n * k], 1)
def polys(g):
    if g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    return [q for x in getattr(g, 'geoms', []) for q in polys(x)]
def lines(g):
    if g.is_empty: return []
    if isinstance(g, LineString): return [g]
    return [q for x in getattr(g, 'geoms', []) for q in lines(x)]
def ring(c, q):
    a = np.round(np.asarray(c) / q).astype(int); keep = np.ones(len(a), bool); keep[1:] = (np.diff(a, axis=0) != 0).any(1); a = a[keep]
    d = np.diff(a, axis=0, prepend=np.zeros((1, 2), int)); return d.flatten().tolist()

if 'coast' in WHAT:
    F = list(gshhs('f')); FH = list(gshhs('h'))
    RV = [l.split() for l in open(M + 'riversmeta_f.dat')]; RD = np.memmap(M + 'rivers_f.dat', '<f4', 'r')
    urb = json.load(open(SRC + '/geo/ne_10m_urban_areas.geojson'))['features']
    lakes = json.load(open(SRC + '/geo/ne_10m_lakes.geojson'))['features']
    for s in SITES:
        res = {}
        for key, half, tol, q, src, minarea in (('inner', 42e3, 18, 10, F, 0.02), ('outer', 520e3, 260, 100, FH, 0.6)):
            dla = math.degrees(half * 1.45 / R); dlo = dla / max(0.15, math.cos(math.radians(s['lat'])))
            bx = box(s['lon'] - dlo, s['lat'] - dla, s['lon'] + dlo, s['lat'] + dla); clip = box(-half, -half, half, half)
            out = {'half': half, 'q': q, 'land': [], 'lake': [], 'river': [], 'urban': []}
            for typ, area, a, b, p in src:
                if area < minarea or b < s['lat'] - dla or a > s['lat'] + dla: continue
                for sh in (0, 360, -360):
                    x0, x1 = p[:, 0].min() + sh, p[:, 0].max() + sh
                    if x1 < s['lon'] - dlo or x0 > s['lon'] + dlo: continue
                    pp = p + np.array([sh, 0], np.float32)
                    if len(pp) < 4: continue
                    g = make_valid(Polygon(pp)).intersection(bx)
                    for pg in polys(g):
                        e = make_valid(Polygon(project(s, np.asarray(pg.exterior.coords)))).intersection(clip).simplify(tol)
                        for w in polys(e):
                            if w.area > (tol * 3) ** 2:
                                out['land' if typ in (1, 3) else 'lake'].append(ring(w.exterior.coords, q))
            for l in RV:
                if float(l[4]) < s['lat'] - dla or float(l[3]) > s['lat'] + dla: continue
                o, n = int(l[5]) // 4, int(l[6]) // 4; p = np.asarray(RD[o:o + n]).reshape(-1, 2)
                if len(p) < 2 or p[:, 0].max() < s['lon'] - dlo or p[:, 0].min() > s['lon'] + dlo: continue
                if key == 'outer' and n < 160: continue
                g = LineString(p).intersection(bx)
                for ln in lines(g):
                    e = LineString(project(s, np.asarray(ln.coords))).intersection(clip).simplify(tol)
                    for w in lines(e):
                        if w.length > tol * 8: out['river'].append(ring(w.coords, q))
            for f in urb:
                geo = f['geometry']; cs = [geo['coordinates']] if geo['type'] == 'Polygon' else geo['coordinates']
                for c in cs:
                    p = np.asarray(c[0]); 
                    if p[:, 0].max() < s['lon'] - dlo or p[:, 0].min() > s['lon'] + dlo or p[:, 1].max() < s['lat'] - dla or p[:, 1].min() > s['lat'] + dla: continue
                    e = make_valid(Polygon(project(s, p))).intersection(clip).simplify(tol)
                    for w in polys(e):
                        if w.area > (tol * 4) ** 2: out['urban'].append(ring(w.exterior.coords, q))
            res[key] = out
        json.dump(res, open(OUT + f"/data/coast/{s['id']}.json", 'w'), separators=(',', ':'))
        print(s['id'], os.path.getsize(OUT + f"/data/coast/{s['id']}.json") // 1024, 'KB', {k: {a: len(b) for a, b in v.items() if isinstance(b, list)} for k, v in res.items()})

# ---------------------------------------------------------------- launches
MON = {m: i + 1 for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split())}
def when(s):
    m = re.match(r'(\d{4}) (\w{3})\s+(\d+)(?:\s+(\d{2})(\d{2})(?::(\d{2}))?)?', s)
    if not m:
        m = re.match(r'(\d{4}) (\w{3})', s); return int(dt.datetime(int(m[1]), MON[m[2]], 1, tzinfo=dt.timezone.utc).timestamp()), 0
    d = dt.datetime(int(m[1]), MON[m[2]], int(m[3]), int(m[4] or 12), int(m[5] or 0), int(m[6] or 0), tzinfo=dt.timezone.utc)
    return int(d.timestamp()), 1 if m[4] else 0
if 'launches' in WHAT:
    rows = list(csv.DictReader(open(SRC + '/hotham/orbital_launches.csv')))
    sidx = {k: i for i, s in enumerate(SITES) for k in s['gcat']}
    D = {k: [] for k in ('vehicle', 'family', 'agency', 'bloc', 'orbit', 'pad')}
    def ix(k, v):
        if v not in D[k]: D[k].append(v)
        return D[k].index(v)
    out = []
    for r in rows:
        t, p = when(r['Launch_Date'])
        inc = r['first_payload_inclination']; inc = round(float(inc), 1) if inc else None
        mis = r['Mission'].strip() if r['Mission'].strip() not in ('', '-') else r['Flight'].strip()
        out.append([r['Launch_Tag'].strip(), t, p, ix('vehicle', r['LV_Type'].strip()), ix('family', r['family'].strip()), mis, sidx[r['spaceport']], ix('pad', r['Launch_Pad'].strip()), ix('agency', r['Agency'].strip()), ix('bloc', r['country_or_bloc'].strip()), 1 if r['outcome'] == 'success' else 0, ix('orbit', r['orbit'].strip()), inc])
    out.sort(key=lambda x: x[1])
    json.dump({'through': '2026-10-27', 'source': 'GCAT (J. McDowell, planet4589.org), CC BY 4.0, via T. Hotham rocket-launches', **D, 'rows': out}, open(OUT + '/data/launches.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print('launches', len(out), os.path.getsize(OUT + '/data/launches.json') // 1024, 'KB')

# ---------------------------------------------------------------- stars
if 'stars' in WHAT:
    st = json.load(open(SRC + '/geo/stars.6.json'))['features']; a = []
    for f in st:
        ra, de = f['geometry']['coordinates']; bv = f['properties'].get('bv') or 0.4
        a.append([ra % 360, de, float(f['properties']['mag']), float(bv)])
    a = np.array(a); a = a[np.argsort(a[:, 2])]
    q = np.stack([a[:, 0] / 360 * 65535, (a[:, 1] + 90) / 180 * 65535, (a[:, 2] + 2) * 4000, (np.clip(a[:, 3], -0.4, 2.2) + 0.4) * 20000], 1).round().clip(0, 65535).astype('<u2')
    import base64; json.dump({'n': len(q), 'd': base64.b64encode(q.tobytes()).decode()}, open(OUT + '/data/stars.json', 'w')); print('stars', len(q))

# ---------------------------------------------------------------- country outlines for the globe
if 'world' in WHAT:
    g = json.load(open(SRC + '/geo/ne_50m_admin_0_countries.geojson'))['features']; out = []
    for f in g:
        geo = f['geometry']; cs = [geo['coordinates']] if geo['type'] == 'Polygon' else geo['coordinates']; rs = []
        for c in cs:
            p = Polygon(c[0])
            if p.area < 0.4: continue
            e = np.asarray(p.simplify(0.12).exterior.coords)
            if len(e) > 5: rs.append(ring(e, 0.05))
        if rs: out.append([f['properties'].get('ISO_A2_EH') or f['properties'].get('ISO_A2'), rs])
    json.dump({'q': 0.05, 'c': out}, open(OUT + '/data/world.json', 'w'), separators=(',', ':')); print('world', os.path.getsize(OUT + '/data/world.json') // 1024, 'KB')

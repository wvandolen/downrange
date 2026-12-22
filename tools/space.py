#!/usr/bin/env python3
"""Builds public/space: every satellite with a known orbit, the moons, asteroids and comets, probe trajectories and the official names on other worlds.

    python3 tools/space.py            all of it
    python3 tools/space.py sats rocks moons names probes

Sources are fetched from GitHub into /tmp/space-src the first time. They are listed with their licences in CREDITS.md. Needs only the standard library.
"""
import base64, csv, datetime as dt, gzip, io, json, math, os, re, struct, sys, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/public/space'; SRC = os.environ.get('SPACE_SRC', '/tmp/space-src'); os.makedirs(OUT, exist_ok=True); os.makedirs(SRC, exist_ok=True)
SS, HA = 'timmyd7777/SSCore/HEAD/SSData/SolarSystem/', 'haoenandrew/satellite-tracker/HEAD/data/'
FILES = {'active.tle': 'boyan-chen/tle-cache/HEAD/docs/active.tle', 'Satellites.csv': SS + 'Satellites.csv', 'Moons.csv': SS + 'Moons.csv', 'Asteroids.csv': SS + 'Asteroids-13.csv', 'Comets.csv': SS + 'Comets.csv', 'Features.csv': SS + 'Features.csv', 'ephem.json': HA + 'ephem.json', 'orbits.json': HA + 'orbits.json', 'asteroids.json': HA + 'asteroids.json', 'missions.json': HA + 'missions.json', 'gcat.json.gz': HA + 'catalog/objects_all.json.gz'}
def src(name):
    p = f'{SRC}/{name}'
    if not os.path.exists(p): print('fetching', name); open(p, 'wb').write(urllib.request.urlopen('https://raw.githubusercontent.com/' + FILES[name], timeout=120).read())
    return p
def table(name): return list(csv.DictReader(open(src(name), encoding='utf-8', errors='replace')))
def pack(b): return base64.b64encode(gzip.compress(b, 9, mtime=0)).decode()
def save(name, o): s = json.dumps(o, ensure_ascii=False, separators=(',', ':')); open(f'{OUT}/{name}', 'w', encoding='utf-8').write(s); print(f'{name}: {len(s) // 1024} KB')
J2000 = dt.datetime(2000, 1, 1, 12, tzinfo=dt.timezone.utc); days = lambda t: (t - J2000).total_seconds() / 86400
def num(s, d=0.0):
    try: return float(s)
    except (TypeError, ValueError): return d

# ------------------------------------------------------------------ satellites round the Earth
MU, RE, J2 = 398600.4418, 6378.137, 1.08262668e-3; T0 = dt.datetime(2026, 12, 22, 12, tzinfo=dt.timezone.utc); DAY0 = dt.date(1957, 10, 1)
GROUPS = ['Starlink', 'OneWeb', 'Amazon Leo', 'Chinese internet', 'Navigation', 'Space stations', 'Science and weather', 'Watching the Earth', 'Communications', 'Other satellites', 'Rocket stages', 'Debris']
STATES = {'US': 'United States', 'CN': 'China', 'RU': 'Russia', 'SU': 'Soviet Union', 'UK': 'United Kingdom', 'F': 'France', 'J': 'Japan', 'IN': 'India', 'I-ESA': 'Europe', 'D': 'Germany', 'CA': 'Canada', 'I': 'Italy', 'KR': 'South Korea', 'L': 'Luxembourg', 'E': 'Spain', 'AU': 'Australia', 'TR': 'Turkey', 'I-EU': 'European Union', 'I-INT': 'Intelsat', 'NZ': 'New Zealand', 'TW': 'Taiwan', 'FI': 'Finland', 'BR': 'Brazil', 'I-EUM': 'Eumetsat', 'IL': 'Israel', 'ID': 'Indonesia', 'UAE': 'United Arab Emirates', 'GR': 'Greece', 'N': 'Norway', 'SG': 'Singapore', 'SA': 'Saudi Arabia', 'UY': 'Uruguay', 'S': 'Sweden', 'IR': 'Iran', 'I-ARAB': 'Arabsat', 'HK': 'Hong Kong', 'EG': 'Egypt', 'NL': 'Netherlands', 'CH': 'Switzerland', 'PL': 'Poland', 'AR': 'Argentina', 'DK': 'Denmark', 'B': 'Belgium', 'MX': 'Mexico', 'T': 'Thailand', 'UA': 'Ukraine', 'KZ': 'Kazakhstan', 'CZ': 'Czechia', 'BG': 'Bulgaria', 'MY': 'Malaysia', 'P': 'Portugal', 'HU': 'Hungary', 'KP': 'North Korea', 'ZA': 'South Africa', 'VN': 'Vietnam', 'PK': 'Pakistan', 'LT': 'Lithuania', 'AT': 'Austria', 'NG': 'Nigeria', 'DZ': 'Algeria', 'MA': 'Morocco', 'I-EUT': 'Eutelsat', 'I-INM': 'Inmarsat', 'CL': 'Chile', 'PH': 'Philippines', 'EE': 'Estonia', 'RO': 'Romania', 'BM': 'Bermuda', 'QA': 'Qatar', 'OM': 'Oman', 'MC': 'Monaco', 'SK': 'Slovakia', 'SI': 'Slovenia', 'VE': 'Venezuela', 'PE': 'Peru', 'BO': 'Bolivia', 'KE': 'Kenya', 'RW': 'Rwanda', 'ET': 'Ethiopia', 'AO': 'Angola', 'LV': 'Latvia', 'BY': 'Belarus', 'AZ': 'Azerbaijan', 'IQ': 'Iraq', 'KW': 'Kuwait', 'BD': 'Bangladesh', 'LK': 'Sri Lanka', 'NP': 'Nepal', 'HR': 'Croatia', 'IE': 'Ireland', 'TN': 'Tunisia', 'SN': 'Senegal', 'BW': 'Botswana', 'GH': 'Ghana', 'I-NATO': 'NATO', 'TBD': 'Not known'}
OWNERS = {'SPXS': 'SpaceX', 'ONEWEBN': 'OneWeb', 'ONEWEB': 'OneWeb', 'ONEWEBE': 'OneWeb', 'KUIP': 'Amazon', 'NROC': 'US National Reconnaissance Office', 'YUANX': 'Spacesail (Qianfan)', 'ZXW': 'China SatNet (Guowang)', 'PLAN': 'Planet', 'PLNSST': 'Planet', 'AFSMC': 'US Air Force', 'GSFC': 'NASA Goddard', 'ISRO': 'ISRO', 'CNSA': 'CNSA', 'IRIDS': 'Iridium', 'IRID': 'Iridium', 'SDA': 'US Space Development Agency', 'CASC': 'CASC', 'CGSTL': 'Chang Guang (Jilin-1)', 'ORBC': 'Orbcomm', 'GEESP': 'Geespace', 'GLOBT': 'Globalstar', 'GLOBL': 'Globalstar', 'GLOB': 'Globalstar', 'ESA': 'ESA', 'SPIRE': 'Spire', 'SITRO': 'Sitronics', 'HE360': 'HawkEye 360', 'NASDA': 'NASDA', 'JAXA': 'JAXA', 'NOAA': 'NOAA', 'GONETS': 'Gonets', 'ICEYE': 'ICEYE', 'CNES': 'CNES', 'KINEIS': 'Kinéis', 'NSMC': 'China Meteorological Administration', 'TIANMU': 'Tianmu', 'B1440': 'Bureau 1440', 'DORBIT': 'D-Orbit', 'EUTSA': 'Eutelsat', 'UNSEEN': 'Unseenlabs', 'ASI': 'Italian Space Agency', 'BSKG': 'BlackSky', 'EUMET': 'Eumetsat', 'KARI': 'KARI', 'NSPO': 'Taiwan Space Agency', 'AXEL': 'Axelspace', 'SES': 'SES', 'SESSA': 'SES', 'KEPLER': 'Kepler Communications', 'INTELU': 'Intelsat', 'INTELD': 'Intelsat', 'GSAEU': 'EU (Galileo)', 'COPERN/ESA': 'EU (Copernicus)', 'JSC': 'NASA Johnson', 'CMSEO': 'China Manned Space Agency', 'NRL': 'US Naval Research Laboratory', 'TCAN': 'Telesat', 'GPKS': 'Russian Satellite Communications', 'CENTI': 'CentiSpace', 'VKS': 'Russian Space Forces', 'GUKOS': 'Soviet armed forces', 'GUKOSR': 'Soviet armed forces', 'VMF': 'Soviet navy', 'OKB10': 'Soviet armed forces', 'MSVYAZ': 'Soviet communications ministry', 'VVKOV': 'Russian Aerospace Forces', 'VVKOV/IACG': 'Russian Aerospace Forces', 'KVR/IACG': 'Russian Space Forces'}
SPECIAL = {25544: 'International Space Station', 48274: 'Tiangong space station', 20580: 'Hubble Space Telescope', 25867: 'Chandra X-ray Observatory'}
def tle(l1, l2):
    y = int(l1[18:20]); ep = dt.datetime(1900 + y if y > 56 else 2000 + y, 1, 1, tzinfo=dt.timezone.utc) + dt.timedelta(days=float(l1[20:32]) - 1); return ep, float(l2[52:63]), float('0.' + l2[26:33]), float(l2[8:16]), float(l2[17:25]), float(l2[34:42]), float(l2[43:51]), float(l1[33:43])
def group(name, kind, cats, state, orbit):
    n = name.upper(); c = cats
    if kind == 'R': return 10
    if kind in 'DC': return 11
    if '52' in c or n.startswith('STARLINK'): return 0
    if '53' in c or n.startswith('ONEWEB'): return 1
    if '56' in c or n.startswith('KUIPER') or n.startswith('AMAZON LEO'): return 2
    if c & {'55', '128', '57'} or re.match(r'QIANFAN|HULIANWANG|GUOWANG|SATNET|GEESAT', n): return 3
    if c & {'20', '21', '22', '35', '46', '47', '50', '51', '23', '24', '25'} or re.match(r'(NAVSTAR|GPS |BEIDOU|GALILEO|GLONASS|URAGAN|QZS|IRNSS|NVS-)', n): return 4
    if c & {'2', '54'} or re.match(r'(ISS|TIANHE|WENTIAN|MENGTIAN|ZARYA|TIANGONG SPACE|INTERNATIONAL SPACE|SOYUZ MS|PROGRESS MS|SHENZHOU|TIANZHOU|CREW DRAGON|CARGO DRAGON|DRAGON C|CYGNUS)', n): return 5
    if c & {'3', '4', '5', '26', '27'} or re.match(r'(HUBBLE|CHANDRA|NOAA|GOES|METEOSAT|METOP|HIMAWARI|FENGYUN|METEOR-)', n): return 6
    if c & {'6', '8', '48', '49', '112'} or re.match(r'(FLOCK|DOVE|SKYSAT|SENTINEL|LANDSAT|WORLDVIEW|JILIN|GAOFEN|ICEYE|LEMUR|YAOGAN|CARTOSAT|SPOT |PLEIADES|CAPELLA|UMBRA|BLACKSKY)', n): return 7
    if c & {'10', '11', '12', '13', '14', '15', '16', '17', '33', '34', '40', '43', '122', '123', '124', '121'} or orbit.startswith('GEO'): return 8
    return 9
def sats():
    rows = json.load(gzip.open(src('gcat.json.gz')))['rows']; G = {}
    for r in rows:
        if re.fullmatch(r'S\d+', r[0]): G[int(r[0][1:])] = r
    S = {int(x['NORAD_CAT_ID']): x for x in table('Satellites.csv') if num(x['MEAN_MOTION']) > 0}; L = open(src('active.tle')).read().split('\n'); A = {int(L[i + 1][2:7]): (L[i].strip(), L[i + 1], L[i + 2]) for i in range(0, len(L) - 2, 3)}
    out = []; skipped = {'gone': 0, 'unknown': 0, 'far': 0}
    for k in sorted(set(S) | set(A)):
        g, c = G.get(k), S.get(k); nm = (c or {}).get('OBJECT_NAME', '')
        if g and k not in A and (g[7] or g[6] not in ('O', 'OX', 'AO')) and k not in SPECIAL: skipped['gone'] += 1; continue
        if not g and (not nm or re.match(r'UNKNOWN|TBA', nm)): skipped['unknown'] += 1; continue
        if k in A: ep, n, e, i, N, w, M, nd = tle(A[k][1], A[k][2])
        else: ep = dt.datetime.fromisoformat(c['EPOCH']).replace(tzinfo=dt.timezone.utc); n, e, i, N, w, M, nd = (num(c[f]) for f in ('MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION', 'RA_OF_ASC_NODE', 'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'MEAN_MOTION_DOT'))
        d = (T0 - ep).total_seconds() / 86400; nd = max(-0.002, min(0.004, nd)); a = (MU / (n * 2 * math.pi / 86400) ** 2) ** (1 / 3); p = a * (1 - e * e); q = 1.5 * J2 * (RE / p) ** 2 * n * 360; ci = math.cos(math.radians(i))
        if a * (1 + e) > 900000: skipped['far'] += 1; continue
        if a * (1 - e) - RE < 90 and k not in A: skipped['gone'] += 1; continue
        M = (M + 360 * (n * d + nd * d * d)) % 360; N = (N - q * ci * d) % 360; w = (w + q * (2.5 * ci * ci - 0.5) * d) % 360
        if d < 40: n += 2 * nd * d
        kind = (g[5][:1] if g else 'D' if ' DEB' in nm else 'R' if 'R/B' in nm else 'P'); name = SPECIAL.get(k) or (g[2] if g else '') or nm.split(';')[0].title()
        name = re.sub(r'^Starlink (\d+)$', r'Starlink-\1', name).strip(); launch = (g[4] if g else '') or (c or {}).get('LAUNCH_DATE', ''); m = re.match(r'(\d{4})(?:-(\d\d))?(?:-(\d\d))?', launch); day = (dt.date(int(m[1]), int(m[2] or 7), int(m[3] or 1)) - DAY0).days if m else 0
        des = (A[k][1][9:17].strip() if k in A else '') or ''; des = f"{1900 + int(des[:2]) if int(des[:2]) > 56 else 2000 + int(des[:2])}-{des[2:]}" if des[:2].isdigit() else (c or {}).get('OBJECT_ID', ''); D = re.match(r'(\d{4})-(\d{3})([A-Z]*)', des or ''); piece = 0
        for ch in (D[3] if D else ''): piece = piece * 26 + ord(ch) - 64
        cats = set(((c or {}).get('CATEGORIES') or '').split(';')); st = (g[12] if g else '') or 'TBD'; ow = OWNERS.get(g[11]) if g else None
        out.append((k, n, e, i, N, w, M, max(0, day), group(name if g else nm, kind, cats, st, g[10] if g else ''), (1 if k in A else 0) | {'P': 0, 'R': 2, 'C': 4, 'D': 6}.get(kind, 0), STATES.get(st, 'Not known'), ow or '', min(65535, round((g[13] if g else 0) or num((c or {}).get('MASS')))), int(D[1]) - 1957 if D else 255, int(D[2]) if D else 0, min(65535, piece), name))
    st = sorted({o[10] for o in out}); ow = [''] + sorted({o[11] for o in out if o[11]}); b = io.BytesIO(); w = lambda f, v: b.write(struct.pack(f'<{len(out)}{f}', *v)); ang = lambda x, full: min(65535, int(x / full * 65536) % 65536)
    w('I', [o[0] for o in out]); w('f', [o[1] for o in out]); w('H', [min(65535, round(o[2] * 65535)) for o in out]); w('H', [round(o[3] / 180 * 65535) for o in out]); [w('H', [ang(o[k], 360) for o in out]) for k in (4, 5, 6)]; w('H', [o[7] for o in out]); w('H', [o[12] for o in out]); w('H', [o[14] for o in out]); w('H', [o[15] for o in out]); w('B', [o[8] for o in out]); w('B', [o[9] for o in out]); w('B', [st.index(o[10]) for o in out]); w('B', [ow.index(o[11]) for o in out]); w('B', [o[13] for o in out])
    save('sats.json', {'t0': int(T0.timestamp()), 'n': len(out), 'groups': GROUPS, 'states': st, 'owners': ow, 'd': pack(b.getvalue()), 'names': pack('\n'.join(o[16] for o in out).encode())}); cnt = [sum(o[8] == g for o in out) for g in range(len(GROUPS))]; print(f'  {len(out)} objects, {sum(o[9] & 1 for o in out)} of them active; left out {skipped}'); print('  ' + ', '.join(f'{a} {b}' for a, b in zip(GROUPS, cnt)))

# ------------------------------------------------------------------ asteroids and comets
KINDS = ['Near-Earth asteroid', 'Mars-crosser', 'Main-belt asteroid', 'Hilda asteroid', 'Jupiter trojan', 'Centaur', 'Trans-Neptunian object', 'Comet', 'Visitor from another star']
def kind(q, e, com):
    if com: return 8 if e > 1.2 else 7
    a = q / (1 - e) if e < 1 else 1e9
    return 0 if q < 1.3 else 6 if a > 30.1 else 5 if a > 5.5 else 4 if a > 4.9 else 3 if 3.7 < a < 4.2 else 1 if q < 1.666 else 2
def rocks():
    o = []; seen = set()
    def add(q, e, i, w, N, M, n, ep, H, R, num_, name, com):
        tp = ep - 2451545.0 - (M - (360 if M > 180 and not com else 0)) / n if n else 0; o.append((q, e, i, w, N, tp, H, R, kind(q, e, com), num_, name)); seen.add(name.split(' (')[0].lower())
    for com, f in ((False, 'Asteroids.csv'), (True, 'Comets.csv')):
        for r in table(f):
            q, e, i, w, N, M, n = (num(r[k]) for k in ('q', 'e', 'i', 'w', 'N', 'M', 'n')); nm = [x.strip() for x in r['Names'].split(';')]; ident = r['ID'].strip()
            if q <= 0 or n == 0: continue
            if com: pre = nm[0]; name = f'{pre}/{nm[1]}' if re.fullmatch(r'\d+[PDI]', pre) and len(nm) > 1 else f'{pre} ({nm[1]})' if len(nm) > 1 else pre
            else: name = f'{ident} {nm[0]}' if ident else nm[0]
            add(q, e, i, w, N, M, n, num(r['Epoch']), num(r['H'], 20), num(r['Radius']), int(num(ident)), name, com)
    for a in json.load(open(src('asteroids.json')))['asteroids']:   # the famous small ones that are too faint for the big list
        x = a['orbit']; name = re.sub(r' \([^()]*\)$', '', a['name']) if re.match(r'\d+ ', a['name']) else a['name'].strip('()')
        if name.lower() in seen: continue
        o.append((x['q'], x['e'], x['i'], x['w'], x['om'], x['tp'] - 2451545.0, num(a.get('H') or a.get('h'), 20), num(a.get('diam_km') or a.get('diameter_km') or (a.get('size') or {}).get('d')) / 2, kind(x['q'], x['e'], False), int(num(a['des'])) if a['des'].isdigit() else 0, name)); seen.add(name.lower())
    o.sort(key=lambda r: r[6]); b = io.BytesIO(); w = lambda f, v: b.write(struct.pack(f'<{len(o)}{f}', *v)); [w('f', [r[k] for r in o]) for k in range(8)]; w('I', [r[9] for r in o]); w('B', [r[8] for r in o]); save('rocks.json', {'n': len(o), 'kinds': KINDS, 'd': pack(b.getvalue()), 'names': pack('\n'.join(r[10] for r in o).encode())}); print('  ' + ', '.join(f'{k} {sum(r[8] == i for r in o)}' for i, k in enumerate(KINDS)))

# ------------------------------------------------------------------ moons of the planets
PARENT = {3: 'Earth', 4: 'Mars', 5: 'Jupiter', 6: 'Saturn', 7: 'Uranus', 8: 'Neptune', 9: 'Pluto'}
def moons():
    o = []
    for r in table('Moons.csv'):
        k = int(num(r['NAIF ID'])); p = int(str(k)[0]) if k > 99 else 0; v = lambda f, n: float(f'%.{n}g' % num(r[f])); o.append([r['Name'].strip(), PARENT.get(p, '?'), v('q', 8), v('e', 6), v('i', 7), v('w', 7), v('N', 7), v('M', 7), v('n', 11), v('wrate', 7), v('Nrate', 7), v('RA', 7), v('Dec', 7), num(r['Epoch']) - 2451545.0, v('H', 4), v('Radius', 5), v('Mass', 4), v('Rotation', 5), v('Albedo', 3), k])
    save('moons.json', o); print('  ' + ', '.join(f'{p} {sum(x[1] == p for x in o)}' for p in list(PARENT.values()) + ['?']))

# ------------------------------------------------------------------ names on other worlds, from the IAU gazetteer
TYPES = {'AA': 'Crater', 'SF': 'Crater', 'CA': 'Crater chain', 'CB': 'Hollow', 'CH': 'Chaos', 'CM': 'Canyon', 'CO': 'Small hills', 'CR': 'Ovoid ridge', 'DO': 'Ridge', 'ER': 'Eruption', 'FA': 'Bright spot', 'FE': 'Ripples', 'FL': 'Flow', 'FO': 'Trough', 'FR': 'Fracture', 'FT': 'Fluctus', 'IN': 'Island', 'LA': 'Landslide', 'LB': 'Labyrinth', 'LC': 'Small sea', 'LF': 'Landing site', 'LE': 'Dark spot', 'LG': 'Dark patch', 'LI': 'Line', 'LN': 'Ringed feature', 'ME': 'Sea', 'MN': 'Table land', 'MO': 'Mountain', 'OC': 'Ocean', 'PA': 'Marsh', 'PE': 'Volcano', 'PL': 'Plain', 'PM': 'High plain', 'PR': 'Cape', 'RE': 'Region', 'RI': 'Rille', 'RU': 'Cliff', 'SC': 'Scallops', 'SE': 'Serpentine', 'SI': 'Bay', 'SU': 'Furrows', 'TA': 'Tile', 'TE': 'Land', 'TH': 'Small dome', 'UN': 'Dunes', 'VA': 'Valley', 'VI': 'Virga', 'VS': 'Lowland', 'AL': 'Bright area', 'AR': 'Arc', 'AS': 'Astrum'}
def names():
    B = {}
    for r in csv.reader(open(src('Features.csv'), encoding='utf-8', errors='replace')):
        if len(r) < 9 or r[0] != 'FT': continue
        lon = num(r[6]); lon = lon - 360 if lon > 180 else lon; B.setdefault(r[3], []).append((r[1].strip(), round(num(r[5]), 3), round(lon, 3), round(num(r[4]), 2), r[7], '' if r[7] == 'SF' else re.sub(r'\s+', ' ', r[8]).strip().strip('"').rstrip('.')))
    for v in B.values(): v.sort(key=lambda x: (x[4] == 'SF', -x[3]))
    text = lambda v: '\n'.join('\t'.join(str(c) for c in x) for x in v); save('names-moon.json', {'types': TYPES, 'n': len(B['Moon']), 'd': pack(text(B['Moon']).encode())}); rest = {k: v for k, v in B.items() if k != 'Moon'}; save('names.json', {'types': TYPES, 'bodies': {k: len(v) for k, v in rest.items()}, 'd': {k: pack(text(v).encode()) for k, v in rest.items()}})

# ------------------------------------------------------------------ probes, on their real paths
def probes():
    E = json.load(open(src('ephem.json'))); M = {m['launch_tag']: m for m in json.load(open(src('missions.json')))['missions']}; o = {}
    for tag, e in E.items():
        b = bytearray()
        for v in e['d']:
            v = int(v); z = v * 2 if v >= 0 else -v * 2 - 1
            while z > 127: b.append(z & 127 | 128); z >>= 7
            b.append(z)
        m = M.get(tag, {}); o[tag] = {'j0': round(e['j0'] - 2451545.0, 6), 'dt': e['dt'], 'n': e['n'], 'launch': m.get('launch', ''), 'd': pack(bytes(b))}
    R = json.load(open(src('orbits.json'))); save('probes.json', {'paths': o, 'round': {t: {'at': r['center'], 'jd': round(r['jd'] - 2451545.0, 6), 'r': [round(x, 4) for x in r['r']], 'v': [round(x, 7) for x in r['v']]} for t, r in R.items()}})

if __name__ == '__main__':
    for f in (sats, rocks, moons, names, probes):
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()

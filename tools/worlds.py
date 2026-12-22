#!/usr/bin/env python3
"""Makes public/space/maps: one picture per world, all with longitude 0 in the middle and east to the right, plus the Moon's relief.

    python3 tools/worlds.py <folder with the source maps>

The folder holds tex/ (Solar System Scope, CC BY 4.0, and mosaics by NASA and USGS), nasa/ (nasa/NASA-3D-Resources), stel/ (Stellarium's planet textures) and the Moon maps of NASA's CGI Moon Kit.
CREDITS.md names the authors. Needs opencv-python and numpy.
"""
import cv2, numpy as np, os, sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/data'; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/space/maps'); os.makedirs(OUT + '/moon', exist_ok=True); total = 0
def read(f, w=None):
    a = cv2.imread(f'{SRC}/{f}', cv2.IMREAD_UNCHANGED); assert a is not None, f
    if a.dtype == np.uint16: a = (a >> 8).astype(np.uint8)
    if a.ndim == 3 and a.shape[2] == 2: a = a[:, :, 0]
    if a.ndim == 2: a = cv2.cvtColor(a, cv2.COLOR_GRAY2BGR)
    if a.shape[2] == 4: a = a[:, :, :3]
    return a if w is None or a.shape[1] == w else cv2.resize(a, (w, w // 2), interpolation=cv2.INTER_AREA if w < a.shape[1] else cv2.INTER_CUBIC)
def save(name, a, q=78):
    global total; f = f'{OUT}/{name}.webp'; a = np.clip(a, 0, 255).astype(np.uint8); cv2.imwrite(f, a, [cv2.IMWRITE_WEBP_QUALITY, q]); n = os.path.getsize(f); total += n; print(f'{name:12s} {a.shape[1]:5d} {n // 1024:5d} KB')
gray = lambda a: cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32)
def wrapblur(a, s):
    p = int(s * 3) + 2; return cv2.GaussianBlur(np.concatenate([a[:, -p:], a, a[:, :p]], 1), (0, 0), s)[:, p:-p]
def seen(g, lo, hi):
    """1 where a mosaic holds a picture, fading to 0 over its blank parts."""
    m = ((g > lo) & (g < hi)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); m = cv2.erode(m, np.ones((13, 13), np.uint8)); return wrapblur(m.astype(np.float32), 9)
def sharpen(base, detail, w, k=1.0, s=5, lo=4, hi=251):
    """Colours of a complete small map with the fine detail of a larger one, where that has any."""
    b = read(base, w).astype(np.float32); d = gray(read(detail, w)); m = seen(d, lo, hi); return b + ((d - wrapblur(d, s)) * m * k)[:, :, None]
def patch(f, w, tone, lo=6, hi=253, tint=(1, 1, 1)):
    """A mosaic with holes: they get a flat tone, so that nothing is made up."""
    a = read(f, w).astype(np.float32); m = seen(gray(a), lo, hi)[:, :, None]; t = np.array(tone, np.float32); return (a * m + t * (1 - m)) * np.array(tint, np.float32)
def toned(a, sat, mul):
    """Less garish: the source maps are coloured for looks, not after what an eye would see."""
    a = a.astype(np.float32); g = (a * np.array([0.114, 0.587, 0.299], np.float32)).sum(2, keepdims=True); return (g + (a - g) * sat) * np.array(mul, np.float32)
def discs():
    """Little portraits for the lists: every world as a ball of 96 pixels, side by side."""
    global total; import re, json; N = 96; rows = re.search(r"const T = `\n(.*?)`;", open(os.path.join(os.path.dirname(OUT), '../../src/data/worlds.ts'), encoding='utf-8').read(), re.S)[1].strip().split('\n'); W = 8; H = (len(rows) + W) // W; S = np.zeros((H * N, W * N, 4), np.float32); names = []
    y, x = np.mgrid[0:N * 3, 0:N * 3].astype(np.float32); u, v = (x + 0.5) / (N * 1.5) - 1, 1 - (y + 0.5) / (N * 1.5)
    for i, l in enumerate(rows):
        name, _, _, _, _, _, _, col, tex, _ = l.split('|'); names.append(name); k = 0.62 if name == 'Saturn' else 0.94; r = np.hypot(u, v) / k; z = np.sqrt(np.clip(1 - r * r, 0, 1)); X, Y = u / k, v / k; tilt = -0.95 if name in ('Miranda', 'Ariel', 'Umbriel', 'Titania', 'Oberon', 'Triton') else 0.32; c0, s0 = np.cos(tilt), np.sin(tilt); Yy, Zz = Y * c0 + z * s0, z * c0 - Y * s0; lat, lon = np.arcsin(np.clip(Yy, -1, 1)), np.arctan2(X, Zz) + (2.9 if name == 'Pluto' else -1.4 if name in ('Earth', 'Mars') else -0.75 if name == 'Jupiter' else 0.0)
        rgb = np.array([int(col[j:j + 2], 16) for j in (5, 3, 1)], np.float32)
        if name == 'Earth': m = cv2.resize(cv2.imread(os.path.dirname(OUT) + '/../tex/day_4k.webp'), (1024, 512), interpolation=cv2.INTER_AREA).astype(np.float32); cl = cv2.resize(cv2.imread(os.path.dirname(OUT) + '/../tex/clouds_4k.webp'), (1024, 512), interpolation=cv2.INTER_AREA).astype(np.float32); a = np.clip((cl - 40) / 170, 0, 1); m = np.clip(m * 1.35, 0, 255) * (1 - a) + 240 * a
        elif name == 'Moon': m = cv2.resize(cv2.imread(f'{OUT}/moon_4k.webp'), (1024, 512), interpolation=cv2.INTER_AREA).astype(np.float32) * 1.25
        elif tex: q = cv2.imread(f'{OUT}/{tex}.webp'); m = cv2.resize(q, (min(1024, q.shape[1]), min(512, q.shape[0])), interpolation=cv2.INTER_AREA).astype(np.float32) * 1.12
        else: m = None
        c = np.repeat(np.repeat(rgb[None, None], N * 3, 0), N * 3, 1) if m is None else cv2.remap(m, (((lon / (2 * np.pi) + 0.5) % 1) * (m.shape[1] - 1)).astype(np.float32), ((0.5 - lat / np.pi) * (m.shape[0] - 1)).astype(np.float32), cv2.INTER_LINEAR)
        lit = np.clip(X * -0.45 + Y * 0.42 + z * 0.79, 0, 1) ** 0.8 * 1.12 + 0.06 if name != 'Sun' else 0.86 + 0.3 * z; c = np.clip(c * lit[..., None], 0, 255); A = np.clip((1 - r) * N * 1.5 * k + 0.5, 0, 1)
        if name == 'Saturn':
            t2, s2 = np.cos(0.35), np.sin(0.35); a_, b_ = u * t2 - v * s2, u * s2 + v * t2; q = np.hypot(a_, b_ / 0.3) / k; ra = ((q > 1.24) & (q < 1.95) | (q > 2.03) & (q < 2.27)).astype(np.float32); ra = np.where((b_ > 0) & (r < 1), 0, ra)[..., None]; c = c * (1 - ra) + np.array([150, 190, 214], np.float32) * (0.75 + 0.25 * np.sin(q * 40))[..., None] * ra; A = np.maximum(A, ra[..., 0])
        im = np.dstack([c * A[..., None], A * 255]); im = cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA); al = np.maximum(im[..., 3:] / 255, 1e-3); im[..., :3] /= al; S[(i // W) * N:(i // W + 1) * N, (i % W) * N:(i % W + 1) * N] = im
    f = f'{os.path.dirname(OUT)}/discs.webp'; cv2.imwrite(f, np.clip(S, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84]); total += os.path.getsize(f); print(f'discs {len(names)} in {W} x {H}: {os.path.getsize(f) // 1024} KB')
# planets
warm = np.array([0.9, 0.97, 1.03], np.float32)
save('mercury', read('nasa/Mercury.webp', 4096) * warm, 70); save('venus', read('tex/g_venus.jpg', 2048), 80); save('venus_radar', read('nasa/Venus.jpg', 1440), 80); save('mars', toned(read('tex/g_mars.jpg', 4096), 0.62, (0.93, 1.02, 0.94)), 74); save('jupiter', read('tex/g_jupiter.jpg', 4096), 74); save('saturn', read('tex/g_saturn.jpg', 2048), 80); save('uranus', read('tex/g_uranus.jpg', 1024), 80); save('neptune', toned(read('tex/g_neptune.jpg', 1024), 0.55, (1.0, 1.0, 1.0)) * 0.42 + np.array([214, 184, 143], np.float32) * 0.58, 84); save('pluto', np.roll(read('stel/pluto.png', 1024), 512, 1), 84)
# moons
save('phobos', read('nasa/MarsPhobos.jpg', 1440) * np.array([0.78, 0.86, 0.95], np.float32), 74); save('deimos', sharpen('stel/deimos.png', 'nasa/MarsDeimos.jpg', 1024, 0.7, hi=200) * 0.9, 76)
save('io', sharpen('stel/io.png', 'nasa/JupiterIoA.jpg', 1440, 1.0), 80); save('europa', sharpen('stel/europa.png', 'tex/h_europa.webp', 1024, 1.3), 82); save('ganymede', read('tex/g_ganymede.jpg', 2048) * np.array([0.84, 0.93, 1.0], np.float32), 76); save('callisto', patch('tex/h_callisto.webp', 2048, (74, 74, 74), 4, 252, (0.86, 0.95, 1.05)), 72)
save('mimas', sharpen('stel/mimas.png', 'nasa/SaturnMimas.jpg', 1024, 0.7, hi=228), 78); save('enceladus', sharpen('stel/enceladus.png', 'tex/h_enceladus.webp', 2048, 0.8), 72); save('tethys', sharpen('stel/tethys.png', 'nasa/SaturnTethys.jpg', 1024, 0.6, hi=226), 78); save('dione', sharpen('stel/dione.png', 'nasa/SaturnDione.jpg', 1024, 0.5, hi=222), 78); save('rhea', sharpen('stel/rhea.png', 'tex/h_rhea.webp', 2048, 0.7), 72); save('titan', read('stel/titan.png', 512), 88); save('hyperion', read('stel/hyperion.png', 512), 84); save('iapetus', (read('nasa/SaturnIapetus.jpg', 1440) * 0.84 + 26) * np.array([0.86, 0.95, 1.0], np.float32), 78); save('phoebe', read('stel/phoebe.png', 512), 84)
for n, t in (('miranda', (118, 122, 124)), ('ariel', (124, 128, 130)), ('umbriel', (92, 94, 96)), ('titania', (118, 124, 130)), ('oberon', (100, 106, 114))): save(n, patch(f'nasa/Uranus{n.title()}.jpg', 1440, t, 14, 255, (0.97, 0.99, 1.02)), 76)
tr = read('tex/h_triton.webp', 2048); tr[:, :28] = tr[:, 28:56][:, ::-1]; tr[:, -28:] = tr[:, -56:-28][:, ::-1]; save('triton', tr, 78); save('charon', read('stel/charon.png', 512), 84)
for n in ('amalthea', 'janus', 'epimetheus', 'proteus'): save(n, read(f'stel/{n}.png', 512), 82)
# small bodies that a spacecraft has seen
save('ceres', read('tex/g_ceres.jpg', 1024), 80); save('vesta', read('stel/vesta.png', 512), 84); save('bennu', read('stel/bennu.png', 512), 80); save('eros', read('stel/eros.png', 512), 84); save('ida', read('stel/ida.png', 512), 84); save('gaspra', read('stel/gaspra.png', 512), 84)
# Saturn's rings: one row from the inner edge at 74,658 km to the outer at 140,500 km, brightness and how much light they stop
r = cv2.imread(f'{SRC}/tex/p_rings.png', cv2.IMREAD_UNCHANGED)[1:3].mean(0); two = np.stack([np.repeat(r[None, :, :3], 4, 0), np.repeat(np.repeat(r[None, :, 3:], 3, 2), 4, 0)]).reshape(8, -1, 3); cv2.imwrite(f'{OUT}/rings.png', two.round().astype(np.uint8)); total += os.path.getsize(f'{OUT}/rings.png')
# the Moon, near and far, and tiles of 2048 for a close look
m = cv2.imread(f'{SRC}/lroc_color_2025_16k_quality.jpg'); save('moon_8k', cv2.resize(m, (8192, 4096), interpolation=cv2.INTER_AREA), 72); save('moon_4k', cv2.resize(m, (4096, 2048), interpolation=cv2.INTER_AREA), 76); t0 = total
for y in range(4):
    for x in range(8): f = f'{OUT}/moon/{x}{y}.webp'; cv2.imwrite(f, m[y * 2048:(y + 1) * 2048, x * 2048:(x + 1) * 2048], [cv2.IMWRITE_WEBP_QUALITY, 68]); total += os.path.getsize(f)
print(f'moon tiles         {(total - t0) // 1024:5d} KB')
# its slopes to the east and to the north, from the laser altimeter on LRO
h = cv2.imread(f'{SRC}/ldem_16_uint.tif', cv2.IMREAD_UNCHANGED).astype(np.float32) * 0.5; H, W = h.shape; lat = np.radians(90 - (np.arange(H) + 0.5) * 180 / H); px = 2 * np.pi * 1737400 / W; g = h.copy()
for y in range(H):
    s = 0.55 / np.cos(lat[y])
    if s > 0.9: k = min(W // 2 - 1, int(s * 3) | 1); g[y] = cv2.GaussianBlur(np.concatenate([h[y, -k:], h[y], h[y, :k]])[None], (0, 0), min(s, W / 8))[0, k:-k]
e = (np.roll(g, -1, 1) - np.roll(g, 1, 1)) / (2 * px * np.maximum(np.cos(lat), 0.002))[:, None]; n = np.empty_like(g); n[1:-1] = (g[:-2] - g[2:]) / (2 * px); n[0] = n[1]; n[-1] = n[-2]
for nm, b in (('moon_e', e), ('moon_n', n)): save(nm, (127.5 + 127.5 * np.sign(b) * np.sqrt(np.abs(b) / 0.9)).round(), 56)
# the poles once more, seen from above, because a map of the whole Moon pulls them apart: 18 degrees from the pole to the edge
def polar(sgn, n):
    a = (np.arange(n) + 0.5) / n * 2 - 1; X, Y = np.meshgrid(a / 0.98, -a / 0.98); c = np.hypot(X, Y) * 18; la = sgn * (90 - np.minimum(c, 30)); lo = np.degrees(np.arctan2(Y, X)); return la, lo
def lift(img, la, lo): H2, W2 = img.shape[:2]; im = np.concatenate([img[:, -8:], img, img[:, :8]], 1); return cv2.remap(im, ((lo + 180) / 360 * W2 - 0.5 + 8).astype(np.float32), np.clip((90 - la) / 180 * H2 - 0.5, 0, H2 - 1).astype(np.float32), cv2.INTER_LINEAR)
mb = m.copy(); HH = m.shape[0]
for y in list(range(0, HH * 20 // 180)) + list(range(HH - HH * 20 // 180, HH)): s = min(1500, 0.5 / max(np.cos(np.radians(90 - (y + 0.5) * 180 / HH)), 1e-3)); mb[y] = cv2.blur(np.concatenate([m[y, -4500:], m[y], m[y, :4500]])[None], (int(s) * 2 + 1, 1))[0, 4500:-4500] if s > 1 else m[y]
for nm, sg in (('n', 1), ('s', -1)):
    save(f'moon_p{nm}_c', lift(mb, *polar(sg, 1536)), 78); z = cv2.GaussianBlur(lift(g, *polar(sg, 1024)), (0, 0), 0.8); d = 2 * 18 / 180 * np.pi * 1737400 / 0.98 / 1024; gx = np.zeros_like(z); gy = np.zeros_like(z); gx[:, 1:-1] = (z[:, 2:] - z[:, :-2]) / (2 * d); gy[1:-1] = (z[:-2] - z[2:]) / (2 * d); two = np.concatenate([gx, gy], 1); save(f'moon_p{nm}_r', (127.5 + 127.5 * np.sign(two) * np.sqrt(np.abs(two) / 0.9)).round(), 66)
save('moon_h', ((cv2.resize(h, (2048, 1024), interpolation=cv2.INTER_AREA) - 1000) / 20000 * 255).round(), 82); discs(); print(f'all {total / 1048576:.1f} MB')

#!/usr/bin/env python3
"""Bakes the smoke puffs: 16 billowing blobs lit from six sides, so the app can relight them for any sun."""
import numpy as np, cv2, os
from PIL import Image
N, T = 128, 160; rng = np.random.default_rng(7)
def vnoise(c):
    g = rng.random((c + 3, c + 3, c + 3)).astype(np.float32); o = np.empty((N, N, N), np.float32); s = np.empty((c + 3, N, N), np.float32)
    x = (np.arange(N) + .5) / N * c + 1; mx, my = np.meshgrid(x, x); mx = mx.astype(np.float32); my = my.astype(np.float32)
    for i in range(c + 3): s[i] = cv2.remap(g[i], mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    i = np.floor(x).astype(int); f = (x - i).astype(np.float32); f = f * f * (3 - 2 * f)
    for k in range(N): o[k] = s[i[k]] * (1 - f[k]) + s[min(c + 2, i[k] + 1)] * f[k]
    return o
def billow(n): return 1 - np.abs(2 * n - 1)
A = np.zeros((T * 4, T * 4, 4), np.uint8); B = np.zeros_like(A)
ax = (np.arange(N) + .5) / N * 2 - 1; Z, Y, X = np.meshgrid(ax, ax, ax, indexing='ij'); R = np.sqrt(X * X + Y * Y + Z * Z)
for v in range(16):
    f = billow(vnoise(4)) * .42 + billow(vnoise(9)) * .28 + billow(vnoise(18)) * .18 + billow(vnoise(36)) * .12
    lump = vnoise(3) - .5
    d = np.clip((.98 - R * (1.06 + lump * .5) - (1 - f) * .62) * 3.4, 0, 1); d *= np.clip((1 - R) * 5, 0, 1)
    sig = 11.0; dt = 2 / N; tau = d * sig * dt
    def through(axis, rev):
        t = np.flip(tau, axis) if rev else tau; c = np.cumsum(t, axis) - t; return np.flip(c, axis) if rev else c
    view = np.exp(-through(0, False)); a = (1 - np.exp(-tau)); W = view * a; alpha = W.sum(0)
    def lit(axis, rev):
        t = through(axis, rev); return ((np.exp(-t) * .62 + np.exp(-t * .28) * .38) * W).sum(0) / np.maximum(alpha, 1e-3)
    # light arriving from +x, -x, up (-row), down, camera side, behind
    im = [lit(2, True), lit(2, False), lit(1, False), lit(1, True), lit(0, False), lit(0, True)]
    im = [np.clip(cv2.GaussianBlur(q.astype(np.float32), (0, 0), .6), 0, 1) for q in im]; al = np.clip(alpha, 0, 1)
    al = cv2.resize(al.astype(np.float32), (T, T), interpolation=cv2.INTER_CUBIC); im = [cv2.resize(q, (T, T), interpolation=cv2.INTER_CUBIC) for q in im]
    # keep colour valid beyond the edge so filtering never picks up black
    m = (al > .04).astype(np.float32); k = (0, 0)
    im = [np.where(m > 0, q, cv2.GaussianBlur(q * m, k, 6) / np.maximum(cv2.GaussianBlur(m, k, 6), 1e-3)) for q in im]
    r, c = divmod(v, 4); s = (slice(r * T, r * T + T), slice(c * T, c * T + T)); q8 = lambda q: np.clip(q * 255 + .5, 0, 255).astype(np.uint8)
    A[s] = np.dstack([q8(im[0]), q8(im[1]), q8(im[2]), q8(al)]); B[s] = np.dstack([q8(im[3]), q8(im[4]), q8(im[5]), q8(al)])
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'tex')
Image.fromarray(np.dstack([A[..., 0], A[..., 1], A[..., 2]])).save(out + '/puff_a.webp', quality=88, method=6)
Image.fromarray(np.dstack([B[..., 0], B[..., 1], B[..., 2]])).save(out + '/puff_b.webp', quality=88, method=6)
Image.fromarray(A[..., 3]).save(out + '/puff_d.webp', quality=88, method=6)
prev = (A[..., :3].astype(np.float32) @ np.array([.8, .05, .35])).clip(0, 255) * (A[..., 3] / 255.) + 60 * (1 - A[..., 3] / 255.); Image.fromarray(prev.astype(np.uint8)).save('/tmp/puff.png')

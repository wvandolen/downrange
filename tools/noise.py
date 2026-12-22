#!/usr/bin/env python3
"""Works out every sound that is not a voice, from nothing but arithmetic, and writes it to public/sound.   python3 tools/noise.py
Loops are periodic by construction (built from their spectrum), so they join without a seam wherever the player cuts them. Needs numpy and ffmpeg; the control room murmur also needs the recordings left behind by tools/voices.py."""
import glob, json, os, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/public/sound'; SR = 44100; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(7)
db = lambda x: 10 ** (x / 20)
def spectrum(n, shape, seed=None):   # periodic noise with a given amplitude spectrum
    r = np.random.default_rng(seed) if seed is not None else rng; f = np.fft.rfftfreq(n, 1 / SR); X = (r.normal(size=len(f)) + 1j * r.normal(size=len(f))) * shape(np.maximum(f, 0.05)); X[0] = 0; x = np.fft.irfft(X, n); return x / x.std()
def eq(x, shape): f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) * shape(np.maximum(f, 0.05)), len(x))
hay = lambda fp, up, dn: (lambda f: 1 / np.sqrt((fp / f) ** (2 * up) + (f / fp) ** (2 * dn)))   # rises, peaks at fp, falls
hp = lambda fc, n=2: (lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * n))); lp = lambda fc, n=2: (lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * n)))
def pair(n, shape, together):   # left and right share the low notes and differ in the high ones, as from a wide source
    a, b, c = (spectrum(n, shape) for _ in range(3)); g = lambda f: np.sqrt(np.clip(together(f), 0, 1)); h = lambda f: np.sqrt(1 - np.clip(together(f), 0, 1)); m = eq(a, g); return np.stack([m + eq(b, h), m + eq(c, h)])
def slow(n, lo, hi, depth): return np.exp(depth * spectrum(n, lambda f: (f > lo) * (f < hi) * 1.0))   # unsteady loudness
def steepen(p, sigma):
    """Loud sound travels faster where the pressure is higher, so waves lean over until they break into shocks. Weak-shock theory has an exact answer: the upper envelope of parabolas over the running integral of the pressure."""
    n = len(p); q = np.tile(p - p.mean(), 3); phi = np.cumsum(q); K = sigma / np.abs(np.diff(p)).std(); c = 1 / (2 * K); m = len(q); v = np.zeros(m, int); z = np.zeros(m + 1); k = 0; z[0], z[1] = -1e18, 1e18; g = -phi
    for i in range(1, m):
        while True:
            j = v[k]; s = ((g[i] + c * i * i) - (g[j] + c * j * j)) / (2 * c * (i - j))
            if s <= z[k]: k -= 1
            else: break
        k += 1; v[k] = i; z[k] = s; z[k + 1] = 1e18
    out = np.zeros(m); k = 0
    for i in range(m):
        while z[k + 1] < i: k += 1
        out[i] = (v[k] - i) / K
    return out[n:2 * n]
def loud(x, rms): x = x * (rms / np.sqrt(np.mean(x ** 2))); return np.tanh(x * 1.05) / 1.05
def mp3(x, kbps):
    x = np.atleast_2d(x); r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(len(x)), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=(np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes(), capture_output=True, check=True); return r.stdout
index = {'loops': {}, 'hits': {}}; stats = []
def note(name, x): x = np.atleast_2d(x); d = np.diff(x[0]); stats.append((name, x.shape[-1] / SR, 20 * np.log10(np.sqrt(np.mean(x ** 2))), 20 * np.log10(np.abs(x).max()), ((x[0] - x[0].mean()) ** 3).mean() / x[0].std() ** 3, (d ** 3).mean() / d.std() ** 3)); np.save(f'/tmp/snd-{name}.npy', x)
def loop(name, x, kbps): x = np.atleast_2d(x); n = x.shape[-1]; note(name, x); y = np.concatenate([x, x[:, :int(0.4 * SR)]], 1); data = mp3(y, kbps); open(f'{OUT}/{name}.mp3', 'wb').write(data); index['loops'][name] = round(n / SR, 5)
hits = b''
def hit(name, x, kbps=80):
    global hits; x = np.atleast_2d(x); x = x / np.abs(x).max() * 0.89; f = int(0.02 * SR); x[:, -f:] *= np.linspace(1, 0, f); note(name, x); data = mp3(x, kbps); index['hits'][name] = [len(hits), len(data)]; hits += data
T = lambda s: np.arange(int(s * SR)) / SR

def jets():
    n = 12 * SR
    x = pair(n, hay(210, 1.1, 0.98), lambda f: 0.75 / (1 + (f / 160) ** 2)); x = np.stack([eq(c, lp(6000, 1)) for c in x]) * slow(n, 0.2, 2.5, 0.16) * slow(n, 3, 14, 0.14); loop('roar', loud(x, 0.2), 128)
    # crackle: the part of the noise that is made of shocks, in gusts
    out = []; common = spectrum(n, hay(95, 1.4, 1.25))
    for ch in range(2): p = 0.72 * common + 0.7 * spectrum(n, hay(110, 1.4, 1.2)); p = np.where(p > 0, p * 1.25, p * 0.85) * slow(n, 0.4, 5, 0.42); out.append(steepen(p, 3.4))
    x = np.stack([eq(c, lambda f: hp(140, 2)(f) * (np.maximum(f, 140) / 700) ** 0.42 * lp(9000, 1)(f)) for c in out]); loop('crackle', loud(x, 0.155), 128)
    x = pair(int(14 * SR), hay(38, 2.2, 1.9), lambda f: np.full_like(f, 0.8)); x *= slow(x.shape[1], 0.15, 1.6, 0.25); x = np.tanh(x * 0.75); x = np.stack([eq(c, lambda f: hp(20, 3)(f) * lp(260, 2)(f)) for c in x]); loop('rumble', loud(x, 0.26), 80)

def hull():   # what comes through the metal: resonances shaken by the engines
    n = 10 * SR; drive = [spectrum(n, hay(120, 1, 0.7)) * slow(n, 4, 25, 0.2) for _ in range(2)]; modes = np.sort(np.exp(rng.uniform(np.log(42), np.log(1700), 64))); f = np.fft.rfftfreq(n, 1 / SR); H = np.zeros(len(f), complex)
    for m in modes: Q = rng.uniform(3.5, 10); H += (90 / m) ** 0.55 * np.exp(1j * rng.uniform(0, 6.28)) / (1 + 1j * Q * (np.maximum(f, 1) / m - m / np.maximum(f, 1)))
    x = np.stack([np.fft.irfft(np.fft.rfft(d) * H * hp(34, 3)(np.maximum(f, 0.05)), n) for d in drive]); m = (x[0] + x[1]) / 2; x = np.stack([0.7 * m + 0.5 * c for c in x]); x /= x.std()
    rat = np.clip(np.abs(eq(x[0], lp(90))) - 1.9, 0, None); buzz = spectrum(n, hay(2100, 2, 1.6)) * rat; x += 0.5 * buzz / (buzz.std() + 1e-9) * 0.16; loop('hull', loud(x, 0.22), 80)

def surroundings():
    n = 8 * SR; loop('air', loud(pair(n, lambda f: (300 / np.maximum(f, 40)) ** 0.35 * lp(13000, 1)(f), lambda f: np.full_like(f, 0.08)), 0.2), 112)
    n = 18 * SR; x = 0.25 * pair(n, hay(260, 1, 0.9), lambda f: np.full_like(f, 0.2)); t = np.arange(n) / SR
    for c, w, pan in [(2.2, 1.0, 0.3), (6.9, 0.7, 0.75), (10.6, 1.15, 0.45), (15.2, 0.8, 0.15)]:
        d = (t - c + 9) % 18 - 9; rise = np.clip((d + 2.4) / 2.4, 0, 1) ** 2; env = np.where(d < 0, rise, np.exp(-d / 1.5)); foam = np.where(d < -0.3, 0, np.exp(-np.clip(d, 0, None) / 2.6)); body = spectrum(n, hay(340, 1, 1.0)) * env + spectrum(n, hay(2600, 1, 0.9)) * foam * 0.55; x += w * np.stack([body * np.cos(pan * np.pi / 2), body * np.sin(pan * np.pi / 2)]) * 1.4
    loop('surf', loud(x, 0.12), 96)
    n = 12 * SR; t = np.arange(n) / SR; x = 0.012 * pair(n, hay(500, 1, 0.8), lambda f: np.full_like(f, 0.1))
    for k in range(17):   # crickets: short trains of pulses, each animal on its own note and beat
        f0 = rng.choice([4300, 4750, 3650, 5200, 2900], p=[0.3, 0.25, 0.2, 0.1, 0.15]) * rng.uniform(0.985, 1.015); beats = int(rng.integers(9, 27)); pulses = int(rng.integers(3, 6)); gap = rng.uniform(0.017, 0.03); ph = rng.uniform(0, 1); a = rng.uniform(0.15, 1) ** 2; pan = rng.uniform(0, 1); y = np.zeros(n)
        for b in range(beats):
            for q in range(pulses): i = int(((b + ph) / beats * 12 + q * gap + rng.normal(0, 0.001)) * SR) % n; m = int(0.013 * SR); w = np.sin(np.pi * np.arange(m) / m) ** 2 * np.sin(2 * np.pi * f0 * np.arange(m) / SR); idx = (i + np.arange(m)) % n; y[idx] += w * (0.6 + 0.4 * q / pulses)
        x += a * np.stack([y * np.cos(pan * np.pi / 2), y * np.sin(pan * np.pi / 2)])
    loop('night', loud(x, 0.06), 96)
    clips = sorted(glob.glob('/tmp/tts/cache/*.npz')); rng.shuffle(clips); n = 24 * SR; x = 0.05 * pair(n, hay(140, 1, 1.2), lambda f: np.full_like(f, 0.3))   # many people talking quietly in a large room, too many to follow any of them
    if clips:
        dry = np.zeros((2, n))
        for c in clips[:150]: z = np.load(c); y = np.interp(np.arange(0, len(z['x']) / int(z['sr']), 1 / SR), np.arange(len(z['x'])) / int(z['sr']), z['x']); i = int(rng.integers(n)); idx = (i + np.arange(len(y))) % n; pan = rng.uniform(0.1, 0.9); a = rng.uniform(0.3, 1); dry[0, idx] += y * a * np.cos(pan * np.pi / 2); dry[1, idx] += y * a * np.sin(pan * np.pi / 2)
        ir = np.stack([rng.normal(size=int(1.1 * SR)) * np.exp(-T(1.1) / 0.24)[:int(1.1 * SR)] for _ in range(2)]); wet = np.stack([np.fft.irfft(np.fft.rfft(dry[k]) * np.fft.rfft(ir[k], n), n) for k in range(2)]); wet /= wet.std(); wet = np.stack([eq(c, lambda f: hp(170, 2)(f) * lp(1100, 2)(f)) for c in wet]); x += wet
    loop('room', loud(x, 0.1), 72)

def shots():
    g = lambda s, f: spectrum(int(s * SR), f); wide = lambda y, y2: np.stack([y + 0.35 * y2, y - 0.35 * y2])
    t = T(1.8); thump = np.sin(2 * np.pi * (46 * t + 34 * 0.07 * (1 - np.exp(-t / 0.07)))) * np.exp(-t / 0.26); hit('bang', wide(1.4 * thump + g(1.8, hay(320, 0.8, 0.9)) * (0.9 * np.exp(-t / 0.05) + 0.16 * np.exp(-t / 0.5)), g(1.8, hay(700, 1, 1)) * np.exp(-t / 0.16)))
    t = T(3.2); env = np.exp(-t / 0.7) * (1 - np.exp(-t / 0.012)); hit('blast', wide(1.2 * np.sin(2 * np.pi * 38 * t) * np.exp(-t / 0.4) + g(3.2, hay(170, 1, 0.8)) * env * slow(len(t), 5, 30, 0.35), g(3.2, hay(420, 1, 0.8)) * env))
    t = T(1.4); hit('pop', wide(g(1.4, hay(620, 0.9, 0.8)) * np.exp(-t / 0.035) + 0.7 * np.sin(2 * np.pi * 82 * t) * np.exp(-t / 0.13) + 0.2 * g(1.4, hay(1500, 1, 1)) * np.exp(-t / 0.35), g(1.4, hay(1400, 1, 1)) * np.exp(-t / 0.08)))
    def ring(s, parts, noise, tau): t = T(s); y = sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / d) for f, a, d, p in parts); return wide(y + noise * g(s, hay(1500, 0.8, 0.8)) * np.exp(-t / tau), 0.6 * sum(a * np.sin(2 * np.pi * f * 1.004 * t + p * 2) * np.exp(-t / d) for f, a, d, p in parts))
    hit('tunk', ring(1.1, [(118, 1, 0.09, 0), (263, 0.6, 0.12, 1), (612, 0.35, 0.16, 2), (1240, 0.2, 0.1, 0.4), (2210, 0.1, 0.07, 1.2)], 0.25, 0.012))
    clang = ring(4.2, [(58, 1.3, 0.35, 0), (131, 1, 0.9, 1), (207, 0.8, 1.5, 2), (344, 0.55, 1.2, 0.3), (523, 0.42, 1.0, 1.4), (811, 0.3, 0.8, 2.2), (1187, 0.2, 0.55, 0.8), (1760, 0.1, 0.35, 1.9)], 0.5, 0.03); second = np.roll(clang, int(0.34 * SR), 1) * 0.45; second[:, :int(0.34 * SR)] = 0; hit('clang', clang + second)
    t = T(2.2); hit('thump', wide(1.5 * np.sin(2 * np.pi * (31 * t + 22 * 0.1 * (1 - np.exp(-t / 0.1)))) * np.exp(-t / 0.33) + 0.5 * g(2.2, hay(130, 1, 1.1)) * np.exp(-t / 0.22) + 0.12 * g(2.2, hay(1800, 1, 1)) * np.exp(-t / 0.6) * (1 - np.exp(-t / 0.05)), g(2.2, hay(300, 1, 1)) * np.exp(-t / 0.2)))
    rel = ring(1.6, [(94, 1, 0.12, 0), (187, 0.7, 0.2, 1), (433, 0.4, 0.25, 2), (902, 0.25, 0.16, 0.7)], 0.6, 0.02); late = np.roll(rel, int(0.09 * SR), 1) * 0.6; late[:, :int(0.09 * SR)] = 0; t = T(1.6); hit('release', rel + late + 0.25 * g(1.6, hay(2600, 1, 1)) * np.exp(-t / 0.4))
    t = T(0.42); hit('puff', wide(g(0.42, hay(1700, 1, 0.9)) * (1 - np.exp(-t / 0.006)) * np.exp(-t / 0.075), g(0.42, hay(2600, 1, 0.9)) * np.exp(-t / 0.07)))
    t = T(2.6); up = np.clip(t / 0.3, 0, 1) ** 1.6 * np.exp(-np.clip(t - 0.3, 0, None) / 0.55); hit('ignite', wide(g(2.6, hay(120, 1, 0.75)) * up + 1.1 * np.sin(2 * np.pi * (28 * t + 9 * t * t)) * np.clip(t / 0.22, 0, 1) * np.exp(-np.clip(t - 0.25, 0, None) / 0.35), g(2.6, hay(500, 1, 0.8)) * up))
    t = T(1.5); hit('shut', wide(np.sin(2 * np.pi * (40 * t + 12 * 0.1 * (1 - np.exp(-t / 0.1)))) * np.exp(-t / 0.2) + 0.6 * g(1.5, hay(260, 1, 1)) * (np.exp(-t / 0.06) + 0.35 * np.exp(-((t - 0.21) / 0.05) ** 2) + 0.2 * np.exp(-((t - 0.4) / 0.06) ** 2)), g(1.5, hay(500, 1, 1)) * np.exp(-t / 0.12)))
    def nwave(times, dur, s=5.0):   # shock, slow fall, shock: the double crack of something coming in faster than sound, and its echo rolling round
        t = T(s); y = np.zeros(len(t))
        for t0, a, L in times: u = (t - t0) / L; w = (u >= 0) & (u <= 1); y += a * np.where(w, 1 - 2 * u, 0)
        y = eq(np.concatenate([y, np.zeros(SR)]), lp(5200, 1))[:len(t)]; roll = np.zeros((2, len(t)))
        for k in range(2):
            ir = g(s, hay(160, 1, 0.75)) * np.exp(-t / dur) * (1 - np.exp(-t / 0.06))
            for e in rng.uniform(0.25, 1.9, 5): i = int(e * SR); ir[i:i + 40] += rng.uniform(4, 9) * np.exp(-e / 0.9)
            m = 2 * len(t); r = np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(ir, m), m)[:len(t)]; roll[k] = r / np.abs(r).max()
        return 1.0 * y + 0.34 * roll
    hit('boom3', nwave([(0.02, 1, 0.052), (0.075, 0.7, 0.05), (0.16, 0.9, 0.05)], 0.85)); hit('boom2', nwave([(0.02, 1, 0.09), (0.25, 1, 0.09)], 1.15, 6.0))
    t = T(6.5); x = np.zeros((2, len(t))); room = [np.exp(-T(0.5) / 0.09) * rng.normal(size=int(0.5 * SR)) for _ in range(2)]   # applause: forty pairs of hands, none of them in time
    for k in range(44):
        f0 = rng.uniform(750, 2300); per = rng.uniform(0.17, 0.27); s = rng.uniform(0, 0.7); e = rng.uniform(3.2, 6.1); pan = rng.uniform(0.05, 0.95); a = rng.uniform(0.35, 1); u = s
        while u < e: m = int(0.03 * SR); w = np.exp(-np.arange(m) / SR / 0.0042) * (rng.normal(size=m) * 0.5 + np.sin(2 * np.pi * f0 * np.arange(m) / SR) * 0.7); i = int(u * SR); q = a * rng.uniform(0.6, 1) * min(1, (e - u) / 1.2 + 0.15); x[0, i:i + m] += w * q * np.cos(pan * np.pi / 2); x[1, i:i + m] += w * q * np.sin(pan * np.pi / 2); u += per * rng.uniform(0.86, 1.14)
    x = np.stack([c + 0.05 * np.convolve(c, r)[:len(c)] for c, r in zip(x, room)]); hit('claps', np.stack([eq(c, lp(6500, 1)) for c in x]), 64)
    def bell(f, s=1.7): t = T(s); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in [(1, 1, 0.55), (2.001, 0.35, 0.3), (3.01, 0.16, 0.18), (4.2, 0.07, 0.1)]) * (1 - np.exp(-t / 0.004))
    n = int(2.6 * SR); y = np.zeros(n)
    for f, at in [(587.3, 0), (880, 0.24), (740, 0.48)]: b = bell(f); i = int(at * SR); y[i:i + len(b)] += b[:n - i]
    hit('chime', np.stack([y, np.roll(y, 90)]), 64); t = T(1.1); hit('doors', wide(g(1.1, hay(700, 1, 0.9)) * np.sin(np.pi * np.clip(t / 0.85, 0, 1)) ** 1.5 + 0.9 * np.sin(2 * np.pi * 70 * t) * np.exp(-((t - 0.86) / 0.03) ** 2) * 2, g(1.1, hay(1500, 1, 1)) * np.sin(np.pi * np.clip(t / 0.85, 0, 1)) ** 2), 64)

def burst():   # a rocket blowing up: one hard shock, the fireball tearing itself apart, and a long roll over open ground
    global rng; rng = np.random.default_rng(23); s = 7.5; t = T(s); g = lambda f: spectrum(len(t), f); L = 0.085; u = (t - 0.02) / L; w = np.where((u >= 0) & (u <= 3.2), (1 - u) * np.exp(-1.25 * np.clip(u, 0, None)), 0)   # Friedlander's curve: up at once, down below normal, and back
    body = eq(np.concatenate([w, np.zeros(SR)]), lp(7000, 1))[:len(t)] * 1.25; on = np.clip((t - 0.03) / 0.1, 0, 1); out = np.zeros((2, len(t)))
    for k in range(2):
        tear = g(hay(95, 1, 0.7)) * on * np.exp(-t / 0.62) * slow(len(t), 4, 26, 0.4); crack = steepen(g(hay(240, 1, 0.85)), 6.0) * on * np.exp(-t / 0.5) * slow(len(t), 8, 40, 0.7); roll = g(hay(58, 1, 0.85)) * (1 - np.exp(-t / 0.35)) * np.exp(-t / 1.9) * slow(len(t), 0.8, 5, 0.55)
        for e in np.sort(rng.uniform(0.35, 2.6, 7)): i = int(e * SR); n = int(0.5 * SR); roll[i:i + n] += g(hay(180, 1, 1))[:n] * np.exp(-np.arange(n) / SR / 0.09) * rng.uniform(0.5, 1.5) * np.exp(-e / 1.4)   # tanks and motors going off one by one
        out[k] = body + 0.3 * tear + 0.16 * crack + 0.2 * roll + 0.75 * np.sin(2 * np.pi * (27 * t + 26 * 0.12 * (1 - np.exp(-t / 0.12)))) * np.exp(-t / 0.4) * on
    hit('burst', np.tanh(out / np.abs(out).max() * 1.9), 88)

if sys.argv[1:] == ['+burst']:   # one new sound at the end of the box, the rest left as it is
    index = json.load(open(f'{OUT}/sound.json')); hits = open(f'{OUT}/hits.mp3', 'rb').read(); old = index['hits'].pop('burst', None); hits = hits[:old[0]] if old else hits; burst(); open(f'{OUT}/hits.mp3', 'wb').write(hits); json.dump(index, open(f'{OUT}/sound.json', 'w'), separators=(',', ':')); print(stats[-1]); sys.exit()
for part in (jets, hull, surroundings, shots, burst):
    if len(sys.argv) < 2 or part.__name__ in sys.argv[1:]: part()
if len(sys.argv) < 2: open(f'{OUT}/hits.mp3', 'wb').write(hits); json.dump(index, open(f'{OUT}/sound.json', 'w'), separators=(',', ':'))
for s in stats: print('%-9s %5.2f s  rms %6.1f dB  peak %5.1f dB  skew %5.2f  skew of slope %6.2f' % s)
print({os.path.basename(p): f'{os.path.getsize(p) // 1024} KB' for p in sorted(glob.glob(f'{OUT}/*.mp3')) if 'voice' not in p})

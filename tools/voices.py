#!/usr/bin/env python3
"""Records mission control: every line in src/audio/lines.ts, spoken by the open Kokoro voices, checked by a speech recogniser, packed into public/sound.

  pip install sherpa-onnx numpy, plus ffmpeg on the path
  VOICES=<folder of kokoro-multi-lang-v1_0>  WHISPER=<folder of sherpa-onnx-whisper-small.en>  python3 tools/voices.py [pack ...]
Both folders come from github.com/k2-fsa/sherpa-onnx/releases (tts-models and asr-models). The voices are licensed Apache 2.0."""
import glob, json, os, re, struct, subprocess, sys, tempfile
import numpy as np, sherpa_onnx
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/public/sound'
KOK = os.environ.get('VOICES') or glob.glob('/tmp/tts/model/kokoro-multi-lang*')[0]; WHI = os.environ.get('WHISPER') or '/tmp/tts/asr/sherpa-onnx-whisper-small.en'; CACHE = os.environ.get('CACHE', '/tmp/tts/cache'); os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
# who speaks: (speaker number, tempo) for the American and the British set
CAST = {'a': {'L': (16, 1.0), 'P': (14, 1.0), 'F': (3, 1.02), 'R': (18, 1.02), 'T': (9, 1.0), 'C': (2, 1.02), 'W': (17, 1.04)}, 'b': {'L': (26, 1.0), 'P': (25, 1.02), 'F': (21, 1.02), 'R': (25, 1.0), 'T': (22, 1.02), 'C': (21, 1.0), 'W': (27, 1.02)}}
# words the voices would not know, in the model's own phoneme letters
EXTRA = {'a': {'engines': 'ˈ ɛ n ʤ ə n z', 'destroyed': 'd ə s t ɹ ˈ Y d', 'kilometers': 'k ɪ l ˈ ɑ m ə ɾ ə ɹ z', 'arrays': 'ə ɹ ˈ A z', 'congratulations': 'k ə n ɡ ɹ ˌ æ ʧ ə l ˈ A ʃ ə n z', 'meeco': 'm ˈ i k O', 'seeco': 's ˈ i k O', 'beeco': 'b ˈ i k O', 'trajectories': 't ɹ ə ʤ ˈ ɛ k t ə ɹ i z', 'boostback': 'b ˈ u s t b ˌ æ k', "dragon's": 'd ɹ ˈ æ ɡ ə n z', 'spacex': 's p ˈ A s ˌ ɛ k s', 'satellites': 's ˈ æ ɾ ə l ˌ I t s', 'deorbit': 'd ˌ i ˈ ɔ ɹ b ə t', 'igniters': 'ɪ ɡ n ˈ I ɾ ə ɹ z', 'glenn': 'ɡ l ˈ ɛ n'},
         'b': {'seconds': 's ˈ ɛ k ə n d z', 'stations': 's t ˈ A ʃ ə n z', 'downrange': 'd ˌ W n ɹ ˈ A n ʤ', 'kilometers': 'k ˈ ɪ l ə m ˌ i ː t ə z', 'congratulations': 'k ə n ɡ ɹ ˌ a ʧ ʊ l ˈ A ʃ ə n z', 'vulcain': 'v ʌ l k ˈ a n', 'wenchang': 'w ˌ ʌ n ʧ ˈ a ŋ', 'jiuquan': 'ʤ j ˌ Q ʧ w ˈ ɛ n', 'xichang': 'ʃ ˌ i ː ʧ ˈ a ŋ', 'systems': 's ˈ ɪ s t ə m z', 'chandrayaan': 'ʧ ˌ ʌ n d ɹ ə j ˈ ɑ ː n'}}
# what the recogniser may write for the same sound
SAME = [(r'\bme+[ck]+oh?\b|\bmiko\b|\bmeek ?o\b', 'meco'), (r'\bse+[ck]+oh?\b|\bseek ?o\b|\bseiko\b', 'seco'), (r'\bbe+[ck]+oh?\b|\bbeak ?o\b', 'beco'), (r'\bcue\b|\bqueue\b', 'q'), (r'centre', 'center'), (r'kilometre', 'kilometer'), (r'lift[ -]off', 'liftoff'), (r'shut[ -]off', 'shutoff'), (r'cut[ -]off', 'cutoff'), (r'\bprogramme\b', 'program'), (r'\bvac\b|\bvack\b|\bvec\b|\bback\b', 'vac'), (r'\bohms\b|\bomes\b|\bohm\b', 'oms'), (r'under way', 'underway'), (r'nose ?cone', 'nosecone'), (r'\ball right\b', 'alright'), (r're-?entry', 'reentry')]

def lexicon(k):
    p = f'{CACHE}/lex-{k}.txt'
    if not os.path.exists(p):
        with open(p, 'w', encoding='utf8') as f: f.write(''.join(f'{w} {s}\n' for w, s in EXTRA[k].items())); f.write(open(f"{KOK}/lexicon-{'us' if k == 'a' else 'gb'}-en.txt", encoding='utf8').read())
    return p
_t = {}
def voice(k):
    if k not in _t:
        c = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{KOK}/model.onnx', voices=f'{KOK}/voices.bin', tokens=f'{KOK}/tokens.txt', lexicon=lexicon(k)), num_threads=2, provider='cpu'), max_num_sentences=1); _t[k] = sherpa_onnx.OfflineTts(c)
    return _t[k]
_r = None
def hear(x, sr):
    global _r
    if _r is None: _r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=glob.glob(f'{WHI}/*encoder.int8.onnx')[0], decoder=glob.glob(f'{WHI}/*decoder.int8.onnx')[0], tokens=glob.glob(f'{WHI}/*tokens.txt')[0], language='en', num_threads=2)
    s = _r.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(sr // 3), x, np.zeros(sr // 2)]).astype(np.float32)); _r.decode_stream(s); return s.result.text.strip()
NUMS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split()
def words(n): return NUMS[n] if n < 20 else TENS[n // 10] + (' ' + NUMS[n % 10] if n % 10 else '') if n < 100 else NUMS[n // 100] + ' hundred' + (' ' + words(n % 100) if n % 100 else '') if n < 1000 else words(n // 1000) + ' thousand' + (' ' + words(n % 1000) if n % 1000 else '')
def plain(s):
    s = s.lower().replace('’', "'").replace(',000', '000'); s = re.sub(r'\d+', lambda m: ' ' + words(int(m[0])) + ' ', s); s = re.sub(r"[^a-z' ]", ' ', s)
    for a, b in SAME: s = re.sub(a, b, s)
    return re.sub(r'\s+', '', s)   # spaces do not count: "touch down" is "touchdown"
def off(a, b):   # edit distance per letter
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        q = [i]
        for j, y in enumerate(b, 1): q.append(min(p[j] + 1, q[-1] + 1, p[j - 1] + (x != y)))
        p = q
    return p[-1] / max(1, len(a))

def trim(x, sr, pre=0.012, post=0.07):
    n = int(sr * 0.008); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); on = np.where(e > max(0.006, e.max() * 0.025))[0]
    if not len(on) or len(x) < sr * 0.1: return x
    a, b = max(0, on[0] - int(pre * sr)), min(len(x), on[-1] + int(post * sr)); y = x[a:b].copy(); f = int(0.006 * sr); y[:f] *= np.linspace(0, 1, f); g = int(0.03 * sr); y[-g:] *= np.linspace(1, 0, g); return y
def level(x, sr):   # equal loudness over the loud part of the line, with the lowest rumble taken out
    X = np.fft.rfft(x, len(x) + sr); f = np.fft.rfftfreq(len(x) + sr, 1 / sr); X *= 1 / (1 + (85 / np.maximum(f, 1)) ** 6); x = np.fft.irfft(X)[:len(x)]; n = int(0.05 * sr); r = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); k = 0.13 / np.sqrt(np.mean(r[r > r.max() * 0.25] ** 2)); y = x * k; return np.tanh(y * 0.9) / 0.9 * 0.86
def take(k, who, text, tempo=1.0): sid, v = CAST[k][who]; o = voice(k).generate(text, sid=sid, speed=v * tempo); return np.asarray(o.samples, np.float64), o.sample_rate

def number(k, w):
    """A single number is a hard thing to say: try it several ways and keep the first that is clean, short and understood."""
    best = None
    for text in (w + '.', w + '!', w + ',', w):
        for tempo in (0.95, 1.0, 0.9, 1.06):
            x, sr = take(k, 'L', text, tempo); y = trim(x, sr); n = int(sr * 0.03); e = np.sqrt(np.convolve(y * y, np.ones(n) / n, 'same')); e /= e.max(); humps = int((np.diff((e > 0.1).astype(int)) == 1).sum() + (e[0] > 0.1)); heard = hear(y, sr); t = plain(heard).replace('to', 'two') if w == 'Two' else plain(heard); d = len(y) / sr; bad = off(plain(w), t) + max(0, humps - (2 if w in ('Eight', 'Six', 'Twelve') else 1)) * 0.15 + max(0, d - 0.8) * 2 + max(0, 0.33 - d) * 4
            if best is None or bad < best[0]: best = (bad, y, sr, heard, d)
            if bad == 0: return best
    return best

def main():
    js = subprocess.run(['npx', 'tsx', '-e', "import { PACKS, line } from './src/audio/lines'; const o: any = {}; for (const p in PACKS) for (const k in PACKS[p].lines) o[p + '.' + k] = line(p + '.' + k); console.log(JSON.stringify(o));"], cwd=ROOT, capture_output=True, text=True).stdout; lines = json.loads(js); want = sys.argv[1:] or sorted({i.split('.')[0] for i in lines}); index = json.load(open(f'{OUT}/voice.json')) if os.path.exists(f'{OUT}/voice.json') else {}; worst = []
    for pack in want:
        ids = [i for i in lines if i.startswith(pack + '.')]; k = lines[ids[0]]['set']; blob = b''; table = {}
        for i in ids:
            l = lines[i]; key = i.split('.')[1]; c = f"{CACHE}/{re.sub(r'[^a-z0-9]+', '-', (k + l['who'] + ' ' + l['say']).lower())}.npz"
            if os.path.exists(c): z = np.load(c); x, sr, heard, w = z['x'], int(z['sr']), str(z['heard']), float(z['w'])
            else:
                if re.fullmatch(r'n\d+', key): w, x, sr, heard, d = number(k, l['say'][:-1]); print(f'  {i} {d:.2f} s, off {w:.2f}, heard {heard}')
                else:
                    best = None
                    for tempo in (1.0, 0.94, 1.06, 0.88):
                        y, sr = take(k, l['who'], l['say'], tempo); y = trim(y, sr); heard = hear(y, sr); w = off(plain(l['say']), plain(heard))
                        if best is None or w < best[0] - 0.02: best = (w, y, heard)
                        if w < 0.02: break
                    w, x, heard = best
                x = level(x, sr); np.savez_compressed(c, x=x, sr=sr, heard=heard, w=w)
            if w > 0.08: worst.append((w, i, l['say'], heard))
            with tempfile.NamedTemporaryFile(suffix='.mp3') as t:
                subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', t.name], input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(), check=True); data = open(t.name, 'rb').read()
            table[key] = [len(blob), len(data), round(len(x) / sr, 2)]; blob += data
        open(f'{OUT}/voice-{pack}.mp3', 'wb').write(blob); index[pack] = table; print(f'{pack}: {len(ids)} lines, {sum(v[2] for v in table.values()):.0f} s, {len(blob) / 1024:.0f} KB', flush=True)
    json.dump(index, open(f'{OUT}/voice.json', 'w'), separators=(',', ':'))
    for w, i, s, hd in sorted(worst, reverse=True): print(f'{w:.2f} {i:14} said "{s}"  heard "{hd}"')
main()

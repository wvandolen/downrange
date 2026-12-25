#!/usr/bin/env python3
"""Records mission control in its own languages: every line in src/audio/tongues.ts, spoken by open voices, checked by a speech recogniser, packed into public/sound.

  pip install sherpa-onnx numpy num2words zhconv piper-tts, plus ffmpeg on the path
  MODELS=<folder with the voices below>  WHISPER=<folder of sherpa-onnx-whisper-turbo>  python3 tools/tongues.py [language ...]
All of them come from github.com/k2-fsa/sherpa-onnx/releases (tts-models and asr-models):
  sherpa-onnx-supertonic-3-tts-int8-2026-05-11   Russian, French, Japanese, Hindi, Korean, Italian, Portuguese (code MIT, model OpenRAIL-M)
  kokoro-multi-lang-v1_0                         Mandarin, and Hebrew with the sounds spelled out below (Apache 2.0)
  vits-piper-fa_IR-amir-medium, vits-piper-fa_IR-reza_ibrahim-medium   Persian (data CC0)"""
import glob, json, os, re, subprocess, sys, tempfile, unicodedata
import numpy as np, sherpa_onnx
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/public/sound'; M = os.environ.get('MODELS', '/tmp/tts/model'); WHI = os.environ.get('WHISPER', '/tmp/tts/asr/sherpa-onnx-whisper-turbo'); CACHE = os.environ.get('CACHE', '/tmp/tts/tongues'); os.makedirs(CACHE, exist_ok=True)
RATE = 24000
# who speaks, by the letters of WHO in lines.ts: (voice, tempo)
CAST = {
    'ru': {'L': (9, 1.0), 'P': (7, 1.04), 'F': (8, 1.04), 'T': (1, 1.04), 'R': (5, 1.0), 'C': (6, 1.0), 'W': (6, 1.02)},
    'fr': {'L': (7, 1.04), 'P': (5, 1.04), 'F': (0, 1.04), 'T': (4, 1.02), 'R': (8, 1.0), 'C': (6, 1.0), 'W': (8, 1.0)},
    'ja': {'L': (2, 1.0), 'P': (7, 1.04), 'F': (8, 1.04), 'T': (3, 1.02), 'R': (5, 1.0), 'C': (6, 1.0), 'W': (6, 1.0)},
    'hi': {'L': (6, 1.0), 'P': (8, 1.04), 'F': (1, 1.02), 'T': (5, 1.02), 'R': (7, 1.0), 'C': (7, 1.0), 'W': (7, 1.0)},
    'ko': {'L': (3, 1.0), 'P': (9, 1.04), 'F': (7, 1.04), 'T': (8, 1.02), 'R': (5, 1.0), 'C': (6, 1.0), 'W': (6, 1.0)},
    'it': {'L': (8, 1.02), 'P': (6, 1.04), 'F': (2, 1.04), 'T': (7, 1.02), 'R': (5, 1.0), 'C': (9, 1.0), 'W': (9, 1.0)},
    'pt': {'L': (6, 1.02), 'P': (3, 1.04), 'F': (9, 1.04), 'T': (5, 1.02), 'R': (8, 1.0), 'C': (7, 1.0), 'W': (7, 1.0)},
    'zh': {'L': (49, 1.0), 'P': (50, 1.0), 'F': (52, 1.0), 'T': (47, 1.0), 'R': (51, 1.0), 'C': (52, 1.0), 'W': (50, 1.0)},
    'he': {'L': (29, 0.96), 'P': (43, 1.0), 'F': (42, 0.98), 'T': (16, 0.98), 'R': (43, 1.0), 'C': (43, 1.0), 'W': (16, 1.0)},
    'fa': {'L': (0, 1.0), 'P': (1, 1.0), 'F': (0, 1.04), 'T': (1, 1.04), 'R': (1, 1.0), 'C': (0, 1.0), 'W': (1, 1.0)}}
# Hebrew is written without its vowels, so the sounds of every word are given here
HEB = dict(x.split(' ', 1) for x in '''אבד av'ad
אוויר av'ir
אושרה ushr'a
אחת ax'at
איבדנו ib'adnu
אל 'el
אלף 'elef
אלפיים alp'ayim
אלפים alaf'im
אפס 'efes
ארבע 'arba
ארבעים arba?'im
את et
בדרך bad'erex
בחלל baxal'al
בכוח bek'oax
בעירה be?ir'a
ברכות brax'ot
גובה g'ova
דקה dak'a
האות ha?'ot
ההאצה hahe?ac'a
הופסקה hufsek'a
הופרד hufr'ad
הוצת huc'at
הושלם huSl'am
הושלמה huSlem'a
הושמד huSm'ad
החרטום haxart'om
הטיל hat'il
הטיסה hatis'a
הטלמטריה hatelem'etria
הירח hayar'eax
הכול hak'ol
הלוויין halavy'an
המאיץ hame?'ic
המאיצים hame?ic'im
המגדל hamigd'al
המילוט hamil'ut
המנוע haman'oa
המנועים hameno?'im
המסלול hamasl'ul
המראה hamra?'a
המרכזי hamerkaz'i
המתוכנן hametuxn'an
הנחיה hanxay'a
הנתונים hanetun'im
העליון ha?ely'on
הפרדת hafrad'at
הצתת hacat'at
הקול hak'ol
הראשון hariS'on
הראשי haraS'i
הרביעי harevi?'i
השיגור haSig'ur
השלב haSal'av
השלישי haSliS'i
השמש haS'emeS
השני haSen'i
התחנות hataxan'ot
וחמישה vaxamiS'a
וחמישים vaxamiS'im
וטלמטריה vetelem'etria
ועשרים ve?esr'im
חמישה xamiS'a
חמישים xamiS'im
חמש xam'eS
חמשת xam'eSet
חשמל xaSm'al
טובה tov'a
טיסת tis'at
יציבה yaciv'a
יש y'eS
כוח k'oax
כיבוי kib'uy
כל k'ol
כניסה knis'a
לבעור liv?'or
לוחות lux'ot
לחץ l'axac
לכולם lexul'am
למסלול lemasl'ul
לפנות lifn'ot
לשיגור laSig'ur
לשעה leSa?'a
מאה me?'a
מאות me?'ot
מאיצים ma?ic'im
מאתיים mat'ayim
מגדל migd'al
מהירות mehir'ut
מוכנות muxan'ot
מורידים morid'im
מחדש mexad'aS
מלא mal'e
מנוע man'oa
מנועים meno?'im
מרבי merab'i
מרחק merx'ak
מתחיל matx'il
נפתחו niftex'u
נקלט nikl'at
סופית sof'it
סיים siy'em
עבר av'ar
על 'al
עשר 'eser
עשרה asar'a
עשרים esr'im
עשרת as'eret
פועל po?'el
קילומטר kilom'eter
שבע S'eva
שישים SiS'im
שלוש Sal'oS
שלושים SloS'im
שמונה Sm'one
שמונים Smon'im
שמרו Simr'u
שניות Sniy'ot
שש S'eS
שתיים St'ayim
שתים St'eym
תקין tak'in
תקינים tkin'im
תשע t'eSa'''.split('\n'))
HEB_PAIR = {('אחת', 'עשרה'): "axat esr'e", ('שתים', 'עשרה'): "Steym esr'e", ('עשר', 'אלף'): "as'ar 'elef"}
SOUND = {"'": 'ˈ', 'e': 'ɛ', 'S': 'ʃ', 'c': 'ʦ', 'g': 'ɡ', 'y': 'j', 'r': 'ɾ', '?': 'ʔ'}
HI = {1: 'एक', 2: 'दो', 3: 'तीन', 4: 'चार', 5: 'पाँच', 6: 'छह', 7: 'सात', 8: 'आठ', 9: 'नौ', 10: 'दस', 11: 'ग्यारह', 12: 'बारह', 0: 'शून्य', 15: 'पंद्रह', 20: 'बीस', 25: 'पच्चीस', 30: 'तीस', 40: 'चालीस', 50: 'पचास', 60: 'साठ', 80: 'अस्सी', 100: 'एक सौ', 110: 'एक सौ दस', 120: 'एक सौ बीस', 150: 'एक सौ पचास', 200: 'दो सौ', 500: 'पाँच सौ', 1000: 'एक हज़ार', 2000: 'दो हज़ार', 5000: 'पाँच हज़ार', 10000: 'दस हज़ार', 15000: 'पंद्रह हज़ार', 20000: 'बीस हज़ार', 25000: 'पच्चीस हज़ार'}
UNIT = {'ru': [('км/ч', 'километров в час'), ('км в час', 'километров в час'), ('км', 'километров')], 'fr': [('km/h', 'kilomètres par heure'), ('km', 'kilomètres')], 'it': [('km/h', 'chilometri orari'), ('km orari', 'chilometri orari'), ('km', 'chilometri')], 'pt': [('km/h', 'quilômetros por hora'), ('km', 'quilômetros')], 'hi': [('km/h', 'किलोमीटर प्रति घंटा'), ('km', 'किलोमीटर')], 'ko': [('km/h', '킬로미터'), ('km', '킬로미터')], 'fa': [('km', 'کیلومتر')], 'he': [('קמש', 'קילומטר לשעה'), ('ק"מ', 'קילומטר'), ('km', 'קילומטר')], 'zh': [('km/h', '公里'), ('km', '公里'), ('千米', '公里')], 'ja': [('km/h', 'キロ'), ('km', 'キロ'), ('キロメートル', 'キロ')]}

_t = {}
def lib(k, make):
    if k not in _t: _t[k] = make()
    return _t[k]
def super3():
    d = glob.glob(f'{M}/sherpa-onnx-supertonic-3*')[0]; return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=f'{d}/duration_predictor.int8.onnx', text_encoder=f'{d}/text_encoder.int8.onnx', vector_estimator=f'{d}/vector_estimator.int8.onnx', vocoder=f'{d}/vocoder.int8.onnx', tts_json=f'{d}/tts.json', unicode_indexer=f'{d}/unicode_indexer.bin', voice_style=f'{d}/voice.bin'), num_threads=2)))
def kokoro(lex, rules=''):
    d = glob.glob(f'{M}/kokoro-multi-lang*')[0]; return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt', lexicon=lex), num_threads=2), rule_fsts=rules, max_num_sentences=1))
def piper(n):   # speaks through Piper itself, which knows how Persian letters sound
    from piper_tts import PiperVoice, SynthesisConfig
    v = PiperVoice.load(glob.glob(f'{M}/{n}/*.onnx')[0]); return lambda text, tempo: (np.concatenate([c.audio_float_array for c in v.synthesize(text, SynthesisConfig(length_scale=1 / tempo))]), v.config.sample_rate)
HEB_ID = {}
def heb_words(text):
    """Turns a Hebrew line into the made-up names of its words, which stand in the list of sounds that the voice reads from."""
    w = re.findall(r'[\u05d0-\u05ea]+|[^\u05d0-\u05ea\s]+', text); out = []; i = 0
    while i < len(w):
        s = None
        if i + 1 < len(w) and (w[i], w[i + 1]) in HEB_PAIR: s = HEB_PAIR[w[i], w[i + 1]]; i += 1
        elif w[i] in HEB: s = HEB[w[i]]
        i += 1
        if s is None: out[-1] += w[i - 1]; continue
        for x in s.split(' '): out.append(HEB_ID[x])
    return ' '.join(out)
def heb():
    allw = sorted({x for s in list(HEB.values()) + list(HEB_PAIR.values()) for x in s.split(' ')}); p = f'{CACHE}/hebrew.txt'
    for i, x in enumerate(allw): HEB_ID[x] = 'q' + chr(97 + i // 26) + chr(97 + i % 26) + 'q'
    open(p, 'w', encoding='utf8').write(''.join(f"{HEB_ID[x]} {' '.join(SOUND.get(c, c) for c in x)}\n" for x in allw)); return kokoro(p)
def speak(l, sid, text, tempo=1.0, steps=10):
    if l == 'zh': d = glob.glob(f'{M}/kokoro-multi-lang*')[0]; o = lib('zh', lambda: kokoro(f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt', f'{d}/date-zh.fst,{d}/number-zh.fst')).generate(text, sid=sid, speed=tempo)
    elif l == 'he': t = lib('he', heb); o = t.generate(heb_words(text), sid=sid, speed=tempo)
    elif l == 'fa': n = ['vits-piper-fa_IR-amir-medium', 'vits-piper-fa_IR-reza_ibrahim-medium'][sid]; x, sr = lib(n, lambda: piper(n))(text, tempo); return resample(np.asarray(x, np.float64), sr)
    else: g = sherpa_onnx.GenerationConfig(); g.sid = sid; g.num_steps = steps; g.speed = tempo; g.extra['lang'] = l; o = lib('st', super3).generate(text, g)
    x = np.asarray(o.samples, np.float64)
    return resample(x, o.sample_rate) if len(x) else np.zeros(RATE // 10)
def resample(x, sr):
    if sr == RATE: return x
    n = int(round(len(x) * RATE / sr)); X = np.fft.rfft(x); m = n // 2 + 1; Y = np.zeros(m, complex); k = min(m, len(X)); Y[:k] = X[:k]; return np.fft.irfft(Y, n) * n / len(x)
def hear(l, x):
    r = lib('asr-' + l, lambda: sherpa_onnx.OfflineRecognizer.from_whisper(encoder=glob.glob(f'{WHI}/*encoder.int8.onnx')[0], decoder=glob.glob(f'{WHI}/*decoder.int8.onnx')[0], tokens=glob.glob(f'{WHI}/*tokens.txt')[0], language=l, num_threads=2)); s = r.create_stream(); s.accept_waveform(RATE, np.concatenate([np.zeros(RATE // 3), x, np.zeros(RATE // 2)]).astype(np.float32)); r.decode_stream(s); return s.result.text.strip()

# the recogniser writes at most so much per go; scripts that take many signs a word need shorter goes (seconds)
WINDOW = {'hi': 8, 'fa': 11, 'he': 11, 'ko': 14}

def zh_num(n):
    d = '零一二三四五六七八九'; s = ''
    if n >= 10000: return zh_num(n // 10000) + '万' + (zh_num(n % 10000) if n % 10000 else '')
    if n >= 1000: s += d[n // 1000] + '千'; n %= 1000
    if n >= 100: s += d[n // 100] + '百'; n %= 100
    if n >= 20 or (n >= 10 and s): s += d[n // 10] + '十'; n %= 10
    elif n >= 10: s += '十'; n %= 10
    return s + (d[n] if n or not s else '')
def words(l, n):
    if l == 'hi': return HI.get(n, str(n))
    if l in ('zh', 'ja'): return zh_num(n)
    from num2words import num2words; return num2words(n, lang=l)
KANA = str.maketrans({'ゼ': '零', 'ロ': ''})
def plain(l, s):
    """The bare sounds of a line, so that `50 km` and `fifty kilometres` count as the same."""
    s = unicodedata.normalize('NFKC', s).lower().translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹٬', '0123456789,'))
    if l == 'zh': import zhconv; s = zhconv.convert(s, 'zh-cn')
    for a, b in UNIT[l]: s = re.sub(rf'(?<![^\W\d_]){re.escape(a)}(?![^\W\d_])', ' ' + b + ' ', s) if a.isascii() or l == 'ru' else s.replace(a, b)
    s = re.sub(r'(?<=\d)[ .,](?=\d{3}(?!\d))', '', s); s = re.sub(r'\d+', lambda m: ' ' + words(l, int(m[0])) + ' ', s)
    if l == 'ja': s = re.sub(r'一(?=[千百])', '', s)
    if l == 'zh': s = s.replace('两', '二')
    if l in ('fr', 'it', 'pt'): s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
    if l == 'ru': s = s.replace('ё', 'е')
    if l == 'fa': s = s.replace('ي', 'ی').replace('ك', 'ک').replace('أ', 'ا').replace('ئ', 'ی').replace('آ', 'ا')
    if l == 'he': s = re.sub(r'[\u0591-\u05c7]', '', s).replace('וו', 'ו').replace('יי', 'י')
    return re.sub(r'[\W_]+', '', s) if l != 'hi' else re.sub(r'[^\u0900-\u097f]+', '', s).replace('।', '').replace('़', '').replace('ँ', 'ं')
def align(want, heard):
    """Which part of what was heard belongs to which line, and how far off each line is."""
    w = ''.join(want); own = [i for i, s in enumerate(want) for _ in s]; n, m = len(w), len(heard); D = np.zeros((n + 1, m + 1), np.int32); D[:, 0] = range(n + 1); D[0] = range(m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1): D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + (w[i - 1] != heard[j - 1]))
    e = [0] * len(want); got = [''] * len(want); i, j = n, m
    while i or j:
        k = own[max(0, i - 1)]
        if i and j and D[i, j] == D[i - 1, j - 1] + (w[i - 1] != heard[j - 1]): e[k] += w[i - 1] != heard[j - 1]; got[k] = heard[j - 1] + got[k]; i -= 1; j -= 1
        elif i and D[i, j] == D[i - 1, j] + 1: e[k] += 1; i -= 1
        else: e[k] += 1; got[k] = heard[j - 1] + got[k]; j -= 1
    return [a / max(1, len(s)) for a, s in zip(e, want)], got

def env(x, w=0.008): n = int(RATE * w); return np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same'))
def trim(x, pre=0.012, post=0.07):
    e = env(x); on = np.where(e > max(0.004, e.max() * 0.025))[0]
    if not len(on): return x
    a, b = max(0, on[0] - int(pre * RATE)), min(len(x), on[-1] + int(post * RATE)); y = x[a:b].copy(); f = int(0.006 * RATE); y[:f] *= np.linspace(0, 1, f); g = int(0.03 * RATE); y[-g:] *= np.linspace(1, 0, g); return y
def level(x):   # equal loudness over the loud part of the line, with the lowest rumble taken out
    X = np.fft.rfft(x, len(x) + RATE); f = np.fft.rfftfreq(len(x) + RATE, 1 / RATE); X *= 1 / (1 + (85 / np.maximum(f, 1)) ** 6); x = np.fft.irfft(X)[:len(x)]; n = int(0.05 * RATE); r = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); y = x * 0.13 / np.sqrt(np.mean(r[r > r.max() * 0.25] ** 2)); return np.tanh(y * 0.9) / 0.9 * 0.86
def pieces(x, n):
    """Cuts a count said in one breath at its pauses."""
    e = env(x, 0.012); top = np.percentile(e, 95)
    for quiet in (0.03, 0.05, 0.08, 0.12, 0.17):
        on = e > top * quiet; d = np.diff(on.astype(int)); a = list(np.where(d == 1)[0]); b = list(np.where(d == -1)[0])
        if on[0]: a.insert(0, 0)
        if on[-1]: b.append(len(x) - 1)
        if not a or not b: continue
        for gap in (0.3, 0.24, 0.19, 0.15, 0.12, 0.1, 0.08, 0.065):
            S = [[a[0], b[0]]]
            for p, q in zip(a[1:], b[1:]):
                if p - S[-1][1] < gap * RATE: S[-1][1] = q
                else: S.append([p, q])
            S = [s for s in S if s[1] - s[0] > 0.07 * RATE]
            if len(S) == n: return [trim(x[max(0, p - int(0.03 * RATE)):q + int(0.09 * RATE)]) for p, q in S]
    return None

def record(l, lines):
    """Speaks every line of a language and has it heard again; what was not understood is said another way."""
    said = {i: re.sub(r'\[[^=\]]+=([^\]]+)\]', r'\1', t) for i, (w, t) in lines.items()}; out = {}; nums = [f'{l}.n{k}' for k in range(12, -1, -1)]; sep = {'zh': ',', 'ja': '、', 'fa': '، ', 'hi': ', '}.get(l, ', ')
    have = {}
    for i, t in said.items():
        c = f"{CACHE}/{i}.npz"
        if os.path.exists(c): z = np.load(c); have[i] = z['x'] if str(z['t']) == t and str(z['c']) == str(CAST[l][lines[i][0]]) else None
    todo = [i for i in nums if have.get(i) is None]
    if todo:
        sid, v = CAST[l]['L']; best = None
        for tempo in (0.94, 0.88, 1.0, 0.82):
            for joint in (sep, '. ' if l not in ('zh', 'ja', 'hi') else '。' if l != 'hi' else '। '):
                x = speak(l, sid, joint.join(said[i].rstrip('.。।') for i in nums) + '.', v * tempo); P = pieces(x, 13)
                if not P: continue
                y = np.concatenate([np.concatenate([p, np.zeros(int(0.45 * RATE))]) for p in P]); g = hear(l, y); d = max(len(p) for p in P) / RATE; e, got = align([plain(l, said[i]) for i in nums], plain(l, g)); bad = float(np.mean(e)) + max(0, d - 0.95)
                if best is None or bad < best[0]: best = (bad, P, g, d)
            if best and best[0] < 0.12: break
        if not best or best[0] > 0.12:
            print(l, 'the count did not come apart; saying numbers one by one', flush=True); keep = {}
            for tempo, steps in ((1.0, 10), (0.92, 14), (1.08, 12), (0.86, 16), (1.0, 18)):
                ids = [i for i in nums if i not in keep or keep[i][0] > 0]
                if not ids: break
                X = [trim(speak(l, sid, said[i] + ('।' if l == 'hi' else '。' if l in ('ja', 'zh') else '.'), v * tempo, steps)) for i in ids]; at = 0
                while at < len(ids):   # heard as a count of its own, a few at a time
                    part = slice(at, at + (5 if l in WINDOW else 13)); at = part.stop; e, got = align([plain(l, said[i]) for i in ids[part]], plain(l, hear(l, np.concatenate([np.concatenate([x, np.zeros(int(0.5 * RATE))]) for x in X[part]]))))
                    for i, x, a, b in zip(ids[part], X[part], e, got):
                        if i not in keep or a < keep[i][0] - 0.03: keep[i] = (a, x, b)
            P = [keep[i][1] for i in nums]; best = (float(np.mean([keep[i][0] for i in nums])), P, ' '.join(f'{said[i]}={keep[i][2]}' for i in nums if keep[i][0] > 0) or 'every number', max(len(p) for p in P) / RATE)
        print(f'{l} count: off {best[0]:.2f}, longest {best[3]:.2f} s, heard {best[2]}', flush=True)
        for i, x in zip(nums, best[1]): have[i] = level(x); np.savez_compressed(f'{CACHE}/{i}.npz', x=have[i], t=said[i], c=str(CAST[l]['L']))
    rest = [i for i in said if have.get(i) is None and i not in nums]; takes = {}
    def try_out(ids, tempo, steps, other=0):
        group, size = [], 0; groups = []
        for i in ids:
            sid, v = CAST[l][lines[i][0]]; sid = CAST[l]['LPFTR'[('LPFTR'.index(lines[i][0]) + other) % 5]][0] if other and lines[i][0] in 'LPFTR' else sid; x = trim(speak(l, sid, said[i], v * tempo, steps)); n = len(x) / RATE + 0.6
            if group and size + n > WINDOW.get(l, 24): groups.append(group); group, size = [], 0
            group.append((i, x)); size += n
        if group: groups.append(group)
        for G in groups:
            g = hear(l, np.concatenate([np.concatenate([x, np.zeros(int(0.6 * RATE))]) for _, x in G])); e, got = align([plain(l, said[i]) for i, _ in G], plain(l, g))
            for (i, x), a, b in zip(G, e, got):
                if i not in takes or a < takes[i][0] - 0.03: takes[i] = (a, x, b)
    for k, (tempo, steps, other) in enumerate([(1.0, 10, 0), (0.92, 14, 0), (1.06, 12, 0), (0.86, 16, 0), (0.96, 14, 1), (0.96, 14, 2)]):
        ids = [i for i in rest if i not in takes or takes[i][0] > 0.16]
        if not ids: break
        try_out(ids, tempo, steps, other); print(f'{l} round {k + 1}: {len(ids)} said, {sum(takes[i][0] > 0.16 for i in rest)} not understood yet', flush=True)
    for i in rest: have[i] = level(takes[i][1]); np.savez_compressed(f'{CACHE}/{i}.npz', x=have[i], t=said[i], c=str(CAST[l][lines[i][0]]))
    for a, i in sorted(((takes[i][0], i) for i in rest), reverse=True):
        if a > 0.16: print(f'  {a:.2f} {i:12} said "{said[i]}"  heard "{takes[i][2]}"', flush=True)
    return have

def main():
    js = subprocess.run(['npx', 'tsx', '-e', "import { TONGUES, linesOf } from './src/audio/tongues'; import { line } from './src/audio/lines'; const o: any = {}; for (const l in TONGUES) { const b = linesOf(l as any); for (const p in b) for (const k in b[p]) (o[l] ??= {})[(p ? l + '-' + p : l) + '.' + k] = [line((p || 'b') + '.' + k).who, b[p][k]]; } console.log(JSON.stringify(o));"], cwd=ROOT, capture_output=True, text=True); L = json.loads(js.stdout or sys.exit(js.stderr))
    for l in sys.argv[1:] or list(L):
        have = record(l, L[l]); index = json.load(open(f'{OUT}/voice.json')); packs = sorted({i.split('.')[0] for i in L[l]})
        for p in packs:
            blob = b''; table = {}
            for i in L[l]:
                if i.split('.')[0] != p: continue
                with tempfile.NamedTemporaryFile(suffix='.mp3') as t:
                    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', t.name], input=(np.clip(have[i], -1, 1) * 32767).astype('<i2').tobytes(), check=True); data = open(t.name, 'rb').read()
                table[i.split('.')[1]] = [len(blob), len(data), round(len(have[i]) / RATE, 2)]; blob += data
            open(f'{OUT}/voice-{p}.mp3', 'wb').write(blob); index[p] = table; print(f'{p}: {len(table)} lines, {sum(v[2] for v in table.values()):.0f} s, {len(blob) / 1024:.0f} KB', flush=True)
        json.dump(index, open(f'{OUT}/voice.json', 'w'), separators=(',', ':'))
main()

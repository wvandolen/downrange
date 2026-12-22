"""Makes the two interface fonts from D-DIN-PRO (SIL Open Font License 1.1).

python3 tools/build_fonts.py <folder with the D-DIN-PRO .otf files>

"Downrange Sans" adds a few arrows, a real minus and a-macron. "Downrange Figures" also gives every digit the same width,
so that counting numbers do not jitter. Both are renamed because the licence reserves the name D-DIN for the original.
"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public', 'fonts')


def make(weight, style, family, fixed):
    f = TTFont(os.path.join(SRC, f'D-DIN-PRO-{weight}-{style}.otf')); cff = f['CFF '].cff; top = cff.topDictIndex[0]; cs = top.CharStrings; cmap = f.getBestCmap(); hm = f['hmtx']; gs = f.getGlyphSet(); priv = top.Private
    def bounds(n): p = BoundsPen(gs); gs[n].draw(p); return p.bounds
    def put(name, width, draw, code=None):
        pen = T2CharStringPen(width, gs); draw(pen); c = pen.getCharString(private=priv, globalSubrs=cff.GlobalSubrs)
        if name in cs.charStrings: cs.charStringsIndex[cs.charStrings[name]] = c
        else:
            cs.charStringsIndex.append(c); cs.charStrings[name] = len(cs.charStringsIndex) - 1; top.charset.append(name); order.append(name)
        hm[name] = (round(width), 0)
        if code is not None:
            for t in f['cmap'].tables:
                if t.isUnicode(): t.cmap[code] = name
    order = f.getGlyphOrder()
    xh = bounds(cmap[ord('x')])[3]; cap = bounds(cmap[ord('H')])[3]; w = bounds(cmap[ord('H')]); hy = bounds(cmap[ord('-')]); st = (hy[3] - hy[1])
    def poly(pts):
        def d(p):
            p.moveTo(pts[0]); [p.lineTo(q) for q in pts[1:]]; p.closePath()
        return d
    mid = cap / 2
    def arrow(turn):   # drawn pointing right, then turned
        L, a = 620, 190; pts = [(60, mid - st / 2), (60 + L - st * .9, mid - st / 2), (60 + L - a - st * .25, mid - a), (60 + L - a + st * 1.15, mid - a), (60 + L, mid - st * .1 + st * .1), (60 + L - a + st * 1.15, mid + a), (60 + L - a - st * .25, mid + a), (60 + L - st * .9, mid + st / 2), (60, mid + st / 2)]
        c = (60 + L / 2, mid); r = {0: lambda x, y: (x, y), 1: lambda x, y: (-y, x), 2: lambda x, y: (-x, -y), 3: lambda x, y: (y, -x)}[turn]
        out = [(c[0] + r(x - c[0], y - c[1])[0], c[1] + r(x - c[0], y - c[1])[1]) for x, y in pts]; return poly(out)
    for code, turn, n in ((0x2192, 0, 'arrowright'), (0x2191, 1, 'arrowup'), (0x2190, 2, 'arrowleft'), (0x2193, 3, 'arrowdown')): put(n, 740, arrow(turn), code)
    put('triup', 560, poly([(40, mid - 200), (520, mid - 200), (280, mid + 220)]), 0x25B2); put('tridown', 560, poly([(40, mid + 200), (280, mid - 220), (520, mid + 200)]), 0x25BC)
    plus = cmap[ord('+')]; pw = hm[plus][0]; pb = bounds(plus); my = (pb[1] + pb[3]) / 2; put('minusreal', pw, poly([(pb[0], my - st / 2), (pb[2], my - st / 2), (pb[2], my + st / 2), (pb[0], my + st / 2)]), 0x2212)
    for lo, code, n, h in (('a', 0x101, 'amacron', xh), ('A', 0x100, 'Amacron', cap)):
        g = cmap[ord(lo)]; b = bounds(g); rec = DecomposingRecordingPen(gs); gs[g].draw(rec); cx = (b[0] + b[2]) / 2; hw = (b[2] - b[0]) * .36; y = h + st * .95
        def d(p, rec=rec, cx=cx, hw=hw, y=y): rec.replay(p); poly([(cx - hw, y), (cx + hw, y), (cx + hw, y + st * .8), (cx - hw, y + st * .8)])(p)
        put(n, hm[g][0], d, code)
    if fixed:
        dg = [cmap[ord(c)] for c in '0123456789']; W = max(hm[g][0] for g in dg)
        for g in dg:
            rec = DecomposingRecordingPen(gs); gs[g].draw(rec); dx = round((W - hm[g][0]) / 2)
            def d(p, rec=rec, dx=dx): rec.replay(TransformPen(p, (1, 0, 0, 1, dx, 0)))
            put(g, W, d)
        for t in ('GPOS', 'kern'):
            if t in f: del f[t]
    f.setGlyphOrder(order); f['maxp'].numGlyphs = len(order)
    for r in f['name'].names:
        if r.nameID in (1, 16): r.string = family
        elif r.nameID == 4: r.string = f'{family} {style}'
        elif r.nameID == 6: r.string = f'{family.replace(" ", "")}-{style}'
        elif r.nameID == 3: r.string = f'{family} {style}; from D-DIN-PRO'
    top.FamilyName = family; top.FullName = f'{family} {style}'; cff.fontNames = [f'{family.replace(" ", "")}-{style}']
    f.flavor = 'woff2'; fn = f"{'figures' if fixed else 'sans'}-{weight}.woff2"; f.save(os.path.join(OUT, fn)); print(fn, os.path.getsize(os.path.join(OUT, fn)))


for w, s in ((400, 'Regular'), (600, 'SemiBold'), (700, 'Bold'), (900, 'Heavy')): make(w, s, 'Downrange Sans', False)
for w, s in ((400, 'Regular'), (600, 'SemiBold'), (700, 'Bold')): make(w, s, 'Downrange Figures', True)
f = TTFont(os.path.join(SRC, 'D-DIN-PRO-400-Regular.otf')); open(os.path.join(OUT, 'OFL.txt'), 'w').write('Copyright (c) 2017, Datto Inc. (fonts@datto.com), with Reserved Font Name D-DIN.\n"Downrange Sans" and "Downrange Figures" are modified versions, renamed as the licence asks.\n\n' + f['name'].getDebugName(13).split('http://scripts.sil.org/OFL', 1)[1].strip() + '\n')

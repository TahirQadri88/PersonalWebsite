"""Shrink the fonts embedded in a PDF without changing a word of it.

    python3 tools/slim-pdf.py <in.pdf> <out.pdf>

Not part of the website. Use tools/slim-pdf.sh, which runs this and then
checks the result, rather than this on its own.

WHY. Word embeds nearly a whole font in a PDF — Jameel Noori Nastaleeq is
6 to 8 MB a copy — and in this library that was 92–98% of every large PDF.
A finished PDF needs only the glyphs it draws.

WHAT IT DOES. For every CID TrueType font (Type0 / CIDFontType2, Identity),
the glyph ids actually drawn are collected from every content stream that
uses it — pages, the form XObjects they call, annotation appearances —
tracking the font through q/Q (the font is part of the graphics state, and
missing that once lost whole words). The font program is then cut down to
those glyphs with their ids KEPT (retain_gids), and the shaping tables a
finished PDF never reads are dropped. The ToUnicode map, which copy and
search read, is not touched, so the text a reader can copy cannot change.

A program also used by a plain TrueType font (Word writes Latin runs that
way, sharing the program) keeps every glyph any viewer could reach from
that font's codes. Anything it cannot account for is left whole.

WHAT IT DOES NOT DO. It never re-renders, re-encodes or downsamples an
image, and never rebuilds a font from scratch — Ghostscript was tried for
that first and turned Urdu into the wrong letters and "fl" into "n"."""
import sys, io, pikepdf
from fontTools.ttLib import TTFont
from fontTools import subset

src, dst = sys.argv[1], sys.argv[2]
pdf = pikepdf.open(src)
used = {}            # font stream objgen -> set of gids
fonts = {}           # font stream objgen -> (stream, descendant)
skipped = []

def cid_fonts(resources):
    out = {}
    fs = resources.get('/Font') if resources is not None else None
    if not fs: return out
    for name, fo in fs.items():
        try:
            if fo.get('/Subtype') != '/Type0': continue
            if str(fo.get('/Encoding')) not in ('/Identity-H', '/Identity-V'): skipped.append(str(fo.get('/BaseFont'))+' (encoding)'); continue
            d = fo['/DescendantFonts'][0]
            if d.get('/Subtype') != '/CIDFontType2': continue
            if d.get('/CIDToGIDMap', pikepdf.Name('/Identity')) != pikepdf.Name('/Identity'): skipped.append(str(fo.get('/BaseFont'))+' (gid map)'); continue
            fd = d.get('/FontDescriptor')
            if fd is None or '/FontFile2' not in fd: continue
            s = fd['/FontFile2']; out[str(name)] = s
            fonts[s.objgen] = s
        except Exception as e:
            skipped.append(str(name)+' '+str(e))
    return out

def walk(content_owner, resources, seen):
    key = content_owner.objgen if hasattr(content_owner, 'objgen') else id(content_owner)
    if key in seen: return
    seen.add(key)
    fmap = cid_fonts(resources)
    xobjs = resources.get('/XObject') if resources is not None else None
    current = None
    stack = []   # the font is part of the graphics state: q saves it, Q restores it
    for operands, op in pikepdf.parse_content_stream(content_owner):
        o = str(op)
        if o == 'q':
            stack.append(current)
        elif o == 'Q':
            current = stack.pop() if stack else current
        elif o == 'Tf':
            current = fmap.get(str(operands[0]))
        elif o in ('Tj', "'", '"', 'TJ'):
            if current is None: continue
            items = operands[0] if o == 'TJ' else [operands[-1]]
            for it in items:
                if isinstance(it, pikepdf.String):
                    b = bytes(it)
                    g = used.setdefault(current.objgen, set())
                    for i in range(0, len(b) - 1, 2): g.add(b[i] << 8 | b[i+1])
        elif o == 'Do' and xobjs is not None:
            x = xobjs.get(str(operands[0]))
            if x is not None and x.get('/Subtype') == '/Form':
                walk(x, x.get('/Resources', resources), seen)

# A font program may be shared: Word writes the same embedded TrueType once
# as a CID font and again as a plain TrueType font for Latin runs. The plain
# one draws by character code through the font's own cmap, which the walk
# below does not count, so cutting the program to the CID glyphs alone left
# its Latin as empty boxes. Any program referenced by a font this script
# cannot account for exactly is therefore left whole.
unsafe = set()
plain = {}      # program objgen -> plain TrueType font dicts that also draw with it
def program_of(fo):
    try:
        if fo.get('/Subtype') == '/Type0':
            fd = fo['/DescendantFonts'][0].get('/FontDescriptor')
        else:
            fd = fo.get('/FontDescriptor')
        if fd is None: return None
        for k in ('/FontFile2', '/FontFile3', '/FontFile'):
            if k in fd: return fd[k]
    except Exception: return None
    return None
for obj in pdf.objects:
    try:
        if not isinstance(obj, pikepdf.Dictionary) or obj.get('/Type') != '/Font': continue
        if obj.get('/Subtype') == '/CIDFontType2': continue      # judged through its Type0 parent
        prog = program_of(obj)
        if prog is None: continue
        ok = (obj.get('/Subtype') == '/Type0'
              and str(obj.get('/Encoding')) in ('/Identity-H', '/Identity-V')
              and obj['/DescendantFonts'][0].get('/Subtype') == '/CIDFontType2'
              and obj['/DescendantFonts'][0].get('/CIDToGIDMap', pikepdf.Name('/Identity')) == pikepdf.Name('/Identity'))
        if not ok:
            if obj.get('/Subtype') == '/TrueType':
                plain.setdefault(prog.objgen, []).append(obj)   # its reachable glyphs are added below
            else:
                unsafe.add(prog.objgen)
    except Exception:
        pass

for page in pdf.pages:
    res = page.obj.get('/Resources')
    node = page.obj
    while res is None and node.get('/Parent') is not None:
        node = node['/Parent']; res = node.get('/Resources')
    walk(page, res, set())
    for annot in page.obj.get('/Annots', []) or []:
        ap = annot.get('/AP')
        if ap is not None and isinstance(ap.get('/N'), pikepdf.Stream):
            n = ap['/N']; walk(n, n.get('/Resources'), set())

before = after = 0
for og, s in fonts.items():
    gids = used.get(og)
    if not gids: continue
    if og in unsafe: skipped.append('a program shared with a plain font, left whole'); continue
    raw = s.read_bytes(); before += len(raw)
    f = TTFont(io.BytesIO(raw))
    if og in plain:
        # Every glyph a viewer could reach from a plain TrueType font's codes,
        # by every route the PDF specification allows: the code itself, the
        # code + 0xF000 in a symbol cmap, the code's character in WinAnsi,
        # MacRoman or Standard encoding, and any /Differences name.
        import codecs
        extra = set(); order = f.getGlyphOrder()
        tables = [t for t in f['cmap'].tables] if 'cmap' in f else []
        for fd in plain[og]:
            names = {}
            enc = fd.get('/Encoding')
            if isinstance(enc, pikepdf.Dictionary) and '/Differences' in enc:
                code = 0
                for item in enc['/Differences']:
                    if isinstance(item, int): code = int(item)
                    else: names[code] = str(item)[1:]; code += 1
            for code in range(256):
                cands = {code, 0xF000 + code}
                for cs in ('cp1252', 'mac_roman', 'latin_1'):
                    try: cands.add(ord(bytes([code]).decode(cs)))
                    except Exception: pass
                for t in tables:
                    for c in cands:
                        g = t.cmap.get(c)
                        if g is not None: extra.add(f.getGlyphID(g))
                if code in names and names[code] in order: extra.add(f.getGlyphID(names[code]))
            if code < 256 and len(order) <= 256:
                extra.update(range(len(order)))
        gids = set(gids) | extra
    opts = subset.Options()
    opts.retain_gids = True
    opts.notdef_outline = True
    opts.name_IDs = ['*']; opts.name_legacy = True; opts.name_languages = ['*']
    opts.layout_features = []; opts.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'BASE', 'JSTF', 'morx', 'kerx', 'DSIG']
    opts.hinting = True; opts.glyph_names = True; opts.recalc_bounds = False
    ss = subset.Subsetter(opts)
    ss.populate(gids=sorted(gids | {0}))
    ss.subset(f)
    buf = io.BytesIO(); f.save(buf); new = buf.getvalue()
    if len(new) >= len(raw): before -= len(raw); continue
    s.write(new); after += len(new)
    # /Length1 states the uncompressed size of a TrueType program. It has to
    # follow the program, or the file states a size it no longer has — which
    # is exactly what tools/check.mjs reads to see a bloated font.
    s['/Length1'] = len(new)
pdf.remove_unreferenced_resources()
pdf.save(dst, compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate, recompress_flate=True)
print('fonts %d, %.1f MB -> %.1f MB%s' % (len([1 for og in fonts if used.get(og)]), before/1048576, after/1048576, ('; left alone: ' + '; '.join(sorted(set(skipped)))) if skipped else ''))

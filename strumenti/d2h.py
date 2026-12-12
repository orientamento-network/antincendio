# Converte il modello Word del registro in un modello HTML con la stessa formattazione.
# Uso: python3 d2h.py <cartella docx estratta> <file html di uscita>
import sys, re, html, json, os
from lxml import etree
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
WP = '{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}'
V = '{urn:schemas-microsoft-com:vml}'
SRC, OUT = sys.argv[1], sys.argv[2]
X = lambda f: etree.parse(f'{SRC}/word/{f}').getroot()
def val(e, a='val', d=None):
    return d if e is None else e.get(W + a, d)
def onoff(e):
    if e is None: return None
    v = e.get(W + 'val')
    return v not in ('0', 'false', 'off')
pt = lambda tw: round(int(tw) / 20, 2)

# ---------- stili ----------
ST = {}
for s in X('styles.xml').findall(W + 'style'):
    ST[s.get(W + 'styleId')] = s
dd = X('styles.xml').find(W + 'docDefaults')
def rprops(rPr, base=None):
    p = dict(base or {})
    if rPr is None: return p
    f = rPr.find(W + 'rFonts')
    if f is not None and f.get(W + 'ascii'): p['font'] = f.get(W + 'ascii')
    for k, tag in (('sz', 'sz'),):
        e = rPr.find(W + tag)
        if e is not None: p['sz'] = int(val(e)) / 2
    for k in ('b', 'i', 'smallCaps', 'caps', 'strike', 'webHidden', 'vanish'):
        e = rPr.find(W + k)
        if e is not None: p[k] = onoff(e)
    e = rPr.find(W + 'color')
    if e is not None: p['color'] = val(e)
    e = rPr.find(W + 'u')
    if e is not None: p['u'] = val(e) not in ('none', None)
    e = rPr.find(W + 'vertAlign')
    if e is not None: p['va'] = val(e)
    e = rPr.find(W + 'highlight')
    if e is not None: p['hl'] = val(e)
    e = rPr.find(W + 'shd')
    if e is not None and val(e, 'fill') not in (None, 'auto'): p['rshd'] = val(e, 'fill')
    e = rPr.find(W + 'spacing')
    if e is not None: p['ls'] = pt(val(e))
    return p
def bdr(e):
    if e is None: return None
    v = val(e)
    if v in ('nil', 'none'): return 'none'
    c = val(e, 'color', 'auto'); c = '#000' if c in ('auto', None) else '#' + c
    w = max(0.5, int(val(e, 'sz', '4')) / 8)
    st = 'double' if v == 'double' else 'dashed' if 'dash' in v else 'dotted' if 'dot' in v else 'solid'
    if st == 'double': w = max(w, 2.25)
    return f'{w}pt {st} {c}'
def pprops(pPr, base=None):
    p = dict(base or {})
    if pPr is None: return p
    e = pPr.find(W + 'jc')
    if e is not None: p['jc'] = val(e)
    e = pPr.find(W + 'spacing')
    if e is not None:
        for a in ('before', 'after', 'line', 'lineRule'):
            if e.get(W + a) is not None: p[a] = e.get(W + a)
        if e.get(W + 'beforeAutospacing') == '1': p['before'] = '0'
    e = pPr.find(W + 'ind')
    if e is not None:
        for a in ('left', 'right', 'firstLine', 'hanging', 'start', 'end'):
            if e.get(W + a) is not None: p['ind_' + {'start': 'left', 'end': 'right'}.get(a, a)] = int(e.get(W + a))
        if e.get(W + 'hanging') is not None: p.pop('ind_firstLine', None)
        if e.get(W + 'firstLine') is not None: p.pop('ind_hanging', None)
    e = pPr.find(W + 'shd')
    if e is not None: p['shd'] = val(e, 'fill')
    e = pPr.find(W + 'pBdr')
    if e is not None:
        for s in ('top', 'bottom', 'left', 'right'):
            b = e.find(W + s)
            if b is not None: p['bdr_' + s] = (bdr(b), int(val(b, 'space', '0')))
    for k in ('keepNext', 'keepLines', 'pageBreakBefore', 'contextualSpacing'):
        e = pPr.find(W + k)
        if e is not None: p[k] = onoff(e)
    e = pPr.find(W + 'numPr')
    if e is not None:
        n = e.find(W + 'numId'); l = e.find(W + 'ilvl')
        if n is not None: p['num'] = (val(n), val(l, d='0') if l is not None else p.get('num', (None, '0'))[1])
        elif l is not None and 'num' in p: p['num'] = (p['num'][0], val(l))
    e = pPr.find(W + 'tabs')
    if e is not None:
        t = [x for x in p.get('tabs', [])]
        for tb in e.findall(W + 'tab'):
            pos = int(val(tb, 'pos')); t = [x for x in t if x[1] != pos]
            if val(tb) != 'clear': t.append((val(tb), pos, val(tb, 'leader')))
        p['tabs'] = sorted(t, key=lambda x: x[1])
    e = pPr.find(W + 'outlineLvl')
    if e is not None: p['outline'] = int(val(e))
    return p
def style_chain(sid):
    out = []
    while sid and sid in ST:
        out.insert(0, ST[sid]); b = ST[sid].find(W + 'basedOn'); sid = val(b) if b is not None else None
    return out
DEF_R = rprops(dd.find(W + 'rPrDefault/' + W + 'rPr'))
DEF_P = pprops(dd.find(W + 'pPrDefault/' + W + 'pPr'))
DEFAULT_PSTYLE = next((k for k, s in ST.items() if s.get(W + 'type') == 'paragraph' and s.get(W + 'default') == '1'), None)
DEFAULT_TSTYLE = next((k for k, s in ST.items() if s.get(W + 'type') == 'table' and s.get(W + 'default') == '1'), None)
def pstyle(sid):
    p, r = dict(DEF_P), dict(DEF_R)
    for s in style_chain(sid or DEFAULT_PSTYLE):
        p = pprops(s.find(W + 'pPr'), p); r = rprops(s.find(W + 'rPr'), r)
    return p, r
def rstyle(sid, base):
    r = dict(base)
    for s in style_chain(sid): r = rprops(s.find(W + 'rPr'), r)
    return r
def tstyle(sid):
    t = {}
    for s in style_chain(sid or DEFAULT_TSTYLE):
        tp = s.find(W + 'tblPr')
        if tp is None: continue
        b = tp.find(W + 'tblBorders')
        if b is not None:
            for k in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
                e = b.find(W + k)
                if e is not None: t['b_' + k] = bdr(e)
        m = tp.find(W + 'tblCellMar')
        if m is not None:
            for k in ('top', 'left', 'bottom', 'right'):
                e = m.find(W + k)
                if e is not None: t['m_' + k] = pt(val(e, 'w'))
    return t

# ---------- numerazioni ----------
NUM = X('numbering.xml')
pic = {}
for pb in NUM.findall(W + 'numPicBullet'):
    im = pb.find('.//' + V + 'imagedata')
    if im is not None: pic[pb.get(W + 'numPicBulletId')] = im.get(R + 'id')
nrels = {}
try:
    for r in etree.parse(f'{SRC}/word/_rels/numbering.xml.rels').getroot():
        nrels[r.get('Id')] = r.get('Target')
except OSError: pass
abstr = {a.get(W + 'abstractNumId'): a for a in NUM.findall(W + 'abstractNum')}
nums = {}
for n in NUM.findall(W + 'num'):
    nums[n.get(W + 'numId')] = (abstr.get(val(n.find(W + 'abstractNumId'))), n)
counters = {}
IMGS = set()
def num_label(numId, ilvl):
    if numId in (None, '0') or numId not in nums: return None
    a, n = nums[numId]
    lv = {l.get(W + 'ilvl'): l for l in a.findall(W + 'lvl')}
    L = lv.get(str(ilvl))
    if L is None: return None
    key = a.get(W + 'abstractNumId')
    c = counters.setdefault(key, {})
    il = int(ilvl)
    st = int(val(L.find(W + 'start'), d='1') if L.find(W + 'start') is not None else 1)
    c[il] = c.get(il, st - 1) + 1
    for k in list(c):
        if k > il: del c[k]
    fmt = val(L.find(W + 'numFmt'), d='decimal')
    txt = val(L.find(W + 'lvlText'), d='')
    pb = L.find(W + 'lvlPicBulletId')
    rp = rprops(L.find(W + 'rPr'))
    pp = pprops(L.find(W + 'pPr'))
    suff = val(L.find(W + 'suff'), d='tab')
    if pb is not None and val(pb) in pic:
        src = 'img/' + nrels.get(pic[val(pb)], '').split('/')[-1]; IMGS.add(src)
        return ('img', src, rp, pp, suff)
    if fmt == 'bullet':
        ch = txt
        if rp.get('font') in ('Symbol',) and ch in ('', ''): ch = '•'
        if rp.get('font') == 'Wingdings':
            ch = {'': '➢', '': '▪', '': '✓', '': '❖', '': '◻', '': '●', '': '■'}.get(ch, '▪'); rp.pop('font', None)
        if rp.get('font') == 'Symbol': rp.pop('font', None)
        return ('txt', ch, rp, pp, suff)
    def f(i):
        v = c.get(i, 1)
        lvl = lv.get(str(i)); ff = val(lvl.find(W + 'numFmt'), d='decimal') if lvl is not None else 'decimal'
        if ff == 'lowerLetter': return chr(96 + v)
        if ff == 'upperLetter': return chr(64 + v)
        if ff == 'lowerRoman': return ['i','ii','iii','iv','v','vi','vii','viii','ix','x'][v-1]
        if ff == 'upperRoman': return ['I','II','III','IV','V','VI','VII','VIII','IX','X'][v-1]
        return str(v)
    lab = re.sub(r'%(\d)', lambda m: f(int(m.group(1)) - 1), txt)
    return ('txt', lab, rp, pp, suff)

# ---------- CSS ----------
classes = {}
def cls(css):
    css = ';'.join(x for x in css if x)
    if not css: return ''
    if css not in classes: classes[css] = 'c%d' % len(classes)
    return classes[css]
def rcss(r):
    o = []
    if r.get('font'): o.append(f"font-family:'{r['font']}',{'Verdana' if r['font']!='Verdana' else 'DejaVu Sans'},sans-serif")
    if r.get('sz'): o.append(f"font-size:{r['sz']}pt")
    o.append('font-weight:' + ('bold' if r.get('b') else 'normal'))
    o.append('font-style:' + ('italic' if r.get('i') else 'normal'))
    if r.get('smallCaps'): o.append('font-variant:small-caps')
    if r.get('caps'): o.append('text-transform:uppercase')
    c = r.get('color')
    if c and c != 'auto': o.append('color:#' + c)
    deco = [x for x, on in (('underline', r.get('u')), ('line-through', r.get('strike'))) if on]
    if deco: o.append('text-decoration:' + ' '.join(deco))
    if r.get('va') == 'superscript': o.append('vertical-align:super;font-size:70%')
    if r.get('va') == 'subscript': o.append('vertical-align:sub;font-size:70%')
    if r.get('hl'): o.append('background:' + {'yellow': '#ff0', 'green': '#0f0', 'cyan': '#0ff', 'lightGray': '#ddd'}.get(r['hl'], '#ff0'))
    if r.get('rshd'): o.append('background:#' + r['rshd'])
    if r.get('ls'): o.append(f"letter-spacing:{r['ls']}pt")
    return o
def lineh(p, r):
    lr, ln = p.get('lineRule', 'auto'), p.get('line')
    if ln is None: return 'line-height:1.215'
    if lr in ('exact',): return f'line-height:{pt(ln)}pt'
    if lr == 'atLeast': return f'line-height:max({pt(ln)}pt,1.215em)'
    return f'line-height:{round(int(ln) / 240 * 1.215, 3)}'
def pcss(p, r, intable=False):
    o = []
    jc = p.get('jc')
    o.append('text-align:' + {'both': 'justify', 'center': 'center', 'right': 'right', 'end': 'right', 'distribute': 'justify'}.get(jc, 'left'))
    o.append(f"margin:{pt(p.get('before', 0))}pt {pt(p.get('ind_right', 0))}pt {pt(p.get('after', 0))}pt {pt(p.get('ind_left', 0))}pt")
    if p.get('ind_hanging'): o.append(f"text-indent:-{pt(p['ind_hanging'])}pt")
    elif p.get('ind_firstLine'): o.append(f"text-indent:{pt(p['ind_firstLine'])}pt")
    o.append(lineh(p, r))
    if p.get('shd') and p['shd'] != 'auto': o.append('background:#' + p['shd'])
    for s in ('top', 'bottom', 'left', 'right'):
        b = p.get('bdr_' + s)
        if b and b[0] != 'none': o.append(f'border-{s}:{b[0]};padding-{s}:{b[1]}pt')
    o += rcss(r)
    return o
ESC = lambda s: html.escape(s, quote=False)

# ---------- documento ----------
rels = {r.get('Id'): r.get('Target') for r in etree.parse(f'{SRC}/word/_rels/document.xml.rels').getroot()}
LOOP_OPEN = re.compile(r'\{\{#(\w+)\}\}'); LOOP_CLOSE = re.compile(r'\{\{/(\w+)\}\}')
def runs_html(p, pP, pR, ctx):
    out = []; field = []; in_result = True; skip_field = False
    def emit_runs(container):
        nonlocal skip_field
        for el in container:
            t = el.tag
            if t == W + 'hyperlink' or t == W + 'smartTag' or t == W + 'ins' or t == W + 'sdt' or t == W + 'sdtContent' or t == W + 'fldSimple':
                if t == W + 'fldSimple':
                    ins = el.get(W + 'instr', '').strip().split()
                    if ins and ins[0] in ('PAGE', 'NUMPAGES'):
                        out.append('<span class="f-%s"></span>' % ins[0].lower()); continue
                emit_runs(el.find(W + 'sdtContent') if t == W + 'sdt' else el); continue
            if t != W + 'r': continue
            rPr = el.find(W + 'rPr')
            rs = el.find(W + 'rPr/' + W + 'rStyle')
            r = rprops(rPr, rstyle(val(rs), pR) if rs is not None else pR)
            for c in el:
                ct = c.tag
                if ct == W + 'fldChar':
                    ft = val(c, 'fldCharType')
                    if ft == 'begin': field.append('');
                    elif ft == 'separate':
                        ins = field[-1].strip().split() if field else []
                        if ins and ins[0] in ('PAGE', 'NUMPAGES'):
                            out.append('<span class="f-%s %s"></span>' % (ins[0].lower(), cls(rcss(r)))); skip_field = True
                    elif ft == 'end':
                        if field: field.pop()
                        skip_field = False
                    continue
                if ct == W + 'instrText':
                    if field: field[-1] += c.text or ''
                    continue
                if skip_field: continue
                if r.get('webHidden') or r.get('vanish'): continue
                k = cls(rcss(r))
                if ct == W + 't':
                    out.append(f'<span class="{k}">{ESC(c.text or "")}</span>' if k else ESC(c.text or ''))
                elif ct == W + 'tab':
                    out.append(f'<span class="tab {k}"></span>')
                elif ct == W + 'br':
                    if val(c, 'type') == 'page': out.append('\x00PB\x00')
                    else: out.append('<br>')
                elif ct == W + 'drawing':
                    ext = c.find('.//' + WP + 'extent'); bl = c.find('.//' + A + 'blip')
                    tg = rels.get(bl.get(R + 'embed'), '') if bl is not None else ''
                    if tg.startswith('media/') and not ctx.get('hf'):
                        src = 'img/' + tg.split('/')[-1]; IMGS.add(src)
                        w = int(ext.get('cx')) / 12700; h = int(ext.get('cy')) / 12700
                        an = c.find(WP + 'anchor')
                        if an is not None:
                            ox = an.find(WP + 'positionH/' + WP + 'posOffset'); oy = an.find(WP + 'positionV/' + WP + 'posOffset')
                            x0 = int(ox.text) / 12700 if ox is not None else 0; y0 = int(oy.text) / 12700 if oy is not None else 0
                            out.append(f'<img src="{src}" style="display:block;width:{w:.1f}pt;height:{h:.1f}pt;margin:{y0:.1f}pt 0 0 {x0:.1f}pt">')
                        else:
                            out.append(f'<img src="{src}" style="width:{w:.1f}pt;height:{h:.1f}pt">')
                elif ct == W + 'sym':
                    out.append('•')
                elif ct in (W + 'noBreakHyphen',): out.append('-')
    emit_runs(p)
    return ''.join(out)

def para(p, ctx, intable=False):
    pPr = p.find(W + 'pPr'); ps = p.find(W + 'pPr/' + W + 'pStyle')
    sid = val(ps) if ps is not None else None
    P, Rr = pstyle(sid)
    P = pprops(pPr, P)
    mark = pPr.find(W + 'rPr') if pPr is not None else None
    if intable and ctx.get('tstyle_p'): pass
    body = runs_html(p, P, Rr, ctx)
    txt = re.sub(r'<[^>]+>', '', body).replace('\x00PB\x00', '')
    pre = post = ''
    if '\x00PB\x00' in body:
        first = body.index('\x00PB\x00'); before_txt = re.sub(r'<[^>]+>', '', body[:first]).strip()
        if not before_txt: pre = '<div class="pb"></div>'
        else: post = '<div class="pb"></div>'
        body = body.replace('\x00PB\x00', '')
    # cicli a livello di paragrafo
    st = txt.strip()
    m1, m2 = LOOP_OPEN.fullmatch(st), LOOP_CLOSE.fullmatch(st)
    if m1: return pre + f'<div data-loop="{m1.group(1)}">' + post
    if m2: return pre + '</div>' + post
    lab = ''
    if 'num' in P:
        nl = num_label(*P['num'])
        if nl:
            kind, v, nrp, npp, suff = nl
            P = {**P, **{k: v2 for k, v2 in npp.items() if k.startswith('ind_')}} if not any(k.startswith('ind_') for k in (pprops(pPr) if pPr is not None else {})) else P
            hang = P.get('ind_hanging', 0)
            lr = {**(rprops(mark, Rr) if mark is not None else Rr), **nrp}  # come Word: il numero segue il segno di paragrafo
            stl = cls(rcss(lr))
            width = ''
            if suff == 'tab':
                tabs = [t[1] for t in P.get('tabs', []) if t[0] == 'left']
                start = P.get('ind_left', 0) - hang
                nxt = next((t for t in tabs if t > start), None)
                wtw = (nxt - start) if nxt else (hang or 360)
                width = f'display:inline-block;min-width:{pt(wtw)}pt;text-indent:0'
            elif suff == 'space': width = 'padding-right:.3em'
            inner = f'<img src="{v}" style="width:9pt;height:9pt;vertical-align:-1pt">' if kind == 'img' else ESC(v)
            lab = f'<span class="nl {stl}" style="{width}">{inner}</span>'
    if mark is not None and not txt.strip() and not lab:
        Rr = rprops(mark, Rr)
    k = cls(pcss(P, Rr, intable))
    attrs = f' class="{k}"'
    if P.get('keepNext'): attrs += ' data-kn="1"'
    if sid in ('Titolo1', 'Titolo2'): attrs += f' data-toc="{1 if sid == "Titolo1" else 2}"'
    if sid in ('Sommario1', 'Sommario2'):
        ctx.setdefault('toc_style', {})[sid] = (k, cls(rcss(Rr)))
        return '\x01TOC\x01'
    if not txt.strip() and not lab and '<img' not in body: body = '&#8203;'
    return pre + f'<p{attrs}>{lab}{body}</p>' + post

def table(t, ctx):
    tPr = t.find(W + 'tblPr')
    tsid = val(tPr.find(W + 'tblStyle')) if tPr is not None and tPr.find(W + 'tblStyle') is not None else None
    TS = tstyle(tsid)
    if tPr is not None:
        b = tPr.find(W + 'tblBorders')
        if b is not None:
            for kk in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
                e = b.find(W + kk)
                if e is not None: TS['b_' + kk] = bdr(e)
        m = tPr.find(W + 'tblCellMar')
        if m is not None:
            for kk in ('top', 'left', 'bottom', 'right'):
                e = m.find(W + kk)
                if e is not None: TS['m_' + kk] = pt(val(e, 'w'))
    grid = [int(g.get(W + 'w')) for g in t.findall(W + 'tblGrid/' + W + 'gridCol')]
    jc = val(tPr.find(W + 'jc')) if tPr is not None and tPr.find(W + 'jc') is not None else None
    ind = tPr.find(W + 'tblInd') if tPr is not None else None
    ml = pt(val(ind, 'w')) if ind is not None and val(ind, 'type') == 'dxa' else 0
    style = [f'width:{pt(sum(grid))}pt']
    if jc == 'center': style.append('margin-left:auto;margin-right:auto')
    elif ml: style.append(f'margin-left:{ml - TS.get("m_left", 5.4)}pt')
    else: style.append(f'margin-left:-{TS.get("m_left", 5.4)}pt')
    rows = t.findall(W + 'tr')
    # vMerge -> rowspan
    layout = []
    for tr in rows:
        cells = []; col = 0
        for tc in tr.findall(W + 'tc'):
            tcPr = tc.find(W + 'tcPr')
            span = int(val(tcPr.find(W + 'gridSpan'), d='1')) if tcPr is not None and tcPr.find(W + 'gridSpan') is not None else 1
            vm = tcPr.find(W + 'vMerge') if tcPr is not None else None
            vmv = None if vm is None else (val(vm) or 'continue')
            cells.append([tc, col, span, vmv, 1]); col += span
        layout.append(cells)
    for ri, cells in enumerate(layout):
        for c in cells:
            if c[3] == 'restart':
                n = 1
                for rj in range(ri + 1, len(layout)):
                    nx = next((x for x in layout[rj] if x[1] == c[1]), None)
                    if nx is not None and nx[3] == 'continue': n += 1
                    else: break
                c[4] = n
    out = [f'<table class="wt" style="{";".join(style)}"><colgroup>' + ''.join(f'<col style="width:{pt(g)}pt">' for g in grid) + '</colgroup>']
    nrows = len(rows)
    for ri, (tr, cells) in enumerate(zip(rows, layout)):
        trPr = tr.find(W + 'trPr')
        hdr = trPr is not None and trPr.find(W + 'tblHeader') is not None and onoff(trPr.find(W + 'tblHeader'))
        h = trPr.find(W + 'trHeight') if trPr is not None else None
        rstyle_ = f' style="height:{pt(val(h))}pt"' if h is not None else ''
        cells_html = []
        for tc, col, span, vmv, rs in cells:
            if vmv == 'continue': continue
            tcPr = tc.find(W + 'tcPr'); cs = []
            last_col = col + span >= len(grid)
            bb = {'top': TS.get('b_top' if ri == 0 else 'b_insideH'), 'bottom': TS.get('b_bottom' if ri + rs >= nrows else 'b_insideH'),
                  'left': TS.get('b_left' if col == 0 else 'b_insideV'), 'right': TS.get('b_right' if last_col else 'b_insideV')}
            mm = {k2: TS.get('m_' + k2, {'left': 5.4, 'right': 5.4}.get(k2, 0)) for k2 in ('top', 'left', 'bottom', 'right')}
            va = 'top'
            if tcPr is not None:
                b = tcPr.find(W + 'tcBorders')
                if b is not None:
                    for k2 in ('top', 'left', 'bottom', 'right'):
                        e = b.find(W + k2) if b.find(W + k2) is not None else b.find(W + {'left': 'start', 'right': 'end'}.get(k2, k2))
                        if e is not None: bb[k2] = bdr(e)
                sh = tcPr.find(W + 'shd')
                if sh is not None and val(sh, 'fill') not in (None, 'auto'): cs.append('background:#' + val(sh, 'fill'))
                v = tcPr.find(W + 'vAlign')
                if v is not None: va = {'center': 'middle', 'bottom': 'bottom'}.get(val(v), 'top')
                m = tcPr.find(W + 'tcMar')
                if m is not None:
                    for k2 in ('top', 'left', 'bottom', 'right'):
                        e = m.find(W + k2)
                        if e is not None: mm[k2] = pt(val(e, 'w'))
            for k2 in ('top', 'right', 'bottom', 'left'):
                cs.append(f'border-{k2}:{bb[k2] or "none"}')
            cs.append(f'padding:{mm["top"]}pt {mm["right"]}pt {mm["bottom"]}pt {mm["left"]}pt')
            cs.append('vertical-align:' + va)
            inner = ''.join(block(e, ctx, True) for e in tc if e.tag in (W + 'p', W + 'tbl'))
            a = f' colspan="{span}"' if span > 1 else ''
            a += f' rowspan="{rs}"' if rs > 1 else ''
            cells_html.append(f'<td{a} class="{cls(cs)}">{inner}</td>')
        rowtxt = ''.join(cells_html)
        plain = re.sub(r'<[^>]+>', '', rowtxt)
        loop = ''
        m1 = LOOP_OPEN.search(plain)
        if m1 and LOOP_CLOSE.search(plain):
            loop = f' data-loop="{m1.group(1)}"'
            rowtxt = LOOP_OPEN.sub('', LOOP_CLOSE.sub('', rowtxt))
        out.append(f'<tr{loop}{rstyle_}{" data-h=\"1\"" if hdr else ""}>{rowtxt}</tr>')
    out.append('</table>')
    return ''.join(out)

def block(e, ctx, intable=False):
    if e.tag == W + 'p': return para(e, ctx, intable)
    if e.tag == W + 'tbl': return table(e, ctx)
    if e.tag == W + 'sdt':
        c = e.find(W + 'sdtContent')
        return ''.join(block(x, ctx, intable) for x in c) if c is not None else ''
    return ''

ctx = {}
body = X('document.xml').find(W + 'body')
parts = []
for e in body:
    if e.tag == W + 'sectPr': continue
    h = block(e, ctx)
    if e.tag == W + 'p' and e.find('.//' + W + 'sectPr') is not None:
        h += '<div class="sect"></div>'
    parts.append(h)
doc = ''.join(parts)
# indice: al posto delle righe del sommario un segnaposto unico
doc = re.sub(r'(\x01TOC\x01)+', '<div id="toc"></div>', doc)

def hf(name):
    if not os.path.exists(f'{SRC}/word/{name}'): name = {'header3.xml': 'header1.xml', 'header4.xml': 'header2.xml', 'footer3.xml': 'footer1.xml', 'footer4.xml': 'footer2.xml'}.get(name, name)
    root = X(name); counters.clear()
    return ''.join(block(e, {'hf': 1}) for e in root if e.tag in (W + 'p', W + 'tbl'))
hdr = {k: hf(f) for k, f in (('h_even', 'header1.xml'), ('h_odd', 'header2.xml'), ('h2_even', 'header3.xml'), ('h2_odd', 'header4.xml'),
                              ('f_even', 'footer1.xml'), ('f_odd', 'footer2.xml'), ('f2_even', 'footer3.xml'), ('f2_odd', 'footer4.xml'))}
toc = ctx.get('toc_style', {})
# unisce gli spezzoni di testo con lo stesso stile (Word spezza le parole, anche i segnaposto)
def unisci(h):
    p = None
    while p != h:
        p = h; h = re.sub(r'<span class="(c\d+)">([^<]*)</span><span class="\1">', r'<span class="\1">\2', h)
    return h
doc = unisci(doc); hdr = {k: unisci(v) for k, v in hdr.items()}
css = '\n'.join(f'.{v}{{{k}}}' for k, v in classes.items())
with open(OUT, 'w') as f:
    f.write('<!-- generato da d2h.py dal modello Word: non modificare a mano -->\n')
    f.write(f'<style>{css}</style>\n')
    f.write('<template id="m-doc">' + doc + '</template>\n')
    for k, v in hdr.items(): f.write(f'<template id="m-{k}">{v}</template>\n')
    f.write('<script type="application/json" id="m-toc">' + json.dumps(toc) + '</script>\n')
print('ok', len(doc), 'classi', len(classes), 'immagini', sorted(IMGS))

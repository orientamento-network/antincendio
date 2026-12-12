# Rifiniture del modello HTML del registro e creazione del modello del rapportino
# Uso: python3 strumenti/d2h.py <docx estratto> site/registro/modello.html && python3 strumenti/post.py
import re, os
D = os.path.join(os.path.dirname(__file__), '..', 'site', 'registro')
s = open(os.path.join(D, 'modello.html')).read()

# --- Allegato III: data in testa (ripetuta con le intestazioni sulle pagine successive), colonne riequilibrate
a = s.index('data-loop="controlli"'); b = s.index('</table></div>', a)
t = s[a:b]
t = re.sub(r'<colgroup>.*?</colgroup>', '<colgroup>' + ''.join(f'<col style="width:{w}pt">' for w in (24, 92, 48, 64, 62, 52, 56, 64.1)) + '</colgroup>', t, count=1)
rows = re.findall(r'<tr.*?</tr>', t)
head, riga, data = rows
head = head.replace('<tr ', '<tr data-h="1" ', 1)
data = data.replace('<tr ', '<tr data-h="1" ', 1)
riga = riga.replace('<p class="c76">&#8203;</p>', '')
riga = re.sub(r'<br><span class="[^"]*"></span>', '', riga)
t = t.replace(rows[0], '\x00H').replace(rows[1], '\x00R').replace(rows[2], '\x00D')
t = t.replace('\x00H', data + head).replace('\x00R', riga).replace('\x00D', '')
# celle più compatte: meno a capo in date, esiti e nomi
t = re.sub(r'<td( colspan="\d+")? class="(c\d+)">', lambda m: f'<td{m.group(1) or ""} class="{m.group(2)}" style="padding:2pt 3pt">', t)
s = s[:a] + t + s[b:]
if 'data-loop="controlli"' not in s: raise SystemExit('errore')
open(os.path.join(D, 'modello.html'), 'w').write(s)

# --- modello del rapportino, con la stessa grafica (stili, intestazioni e piè di pagina del registro)
style = re.search(r'<style>.*?</style>', s, re.S).group(0)
tpl = dict(re.findall(r'<template id="m-([a-z0-9_]+)">(.*?)</template>', s, re.S))
def piede(h):
    return re.sub(r'(<p class="[^"]*">).*?(<span class="tab)', r'\1<span class="c100">29.04.02.Rapporto di intervento sui presidi antincendio_n.{{numero}}_{{cliente}} del {{data_pt}}</span>\2', h, count=1, flags=re.S)
TAB = lambda cols: '<table class="wt" style="width:%spt;margin-left:auto;margin-right:auto"><colgroup>%s</colgroup>' % (round(sum(cols), 2), ''.join(f'<col style="width:{c}pt">' for c in cols))
def cella(cls, pcl, scl, txt, extra=''):
    return f'<td class="{cls}"{extra}><p class="{pcl}"><span class="{scl}">{txt}</span></p></td>'
dati = [('Cliente', '{{cliente}}'), ('Indirizzo', '{{indirizzo}}'), ('Data intervento', '{{data}}'), ('Tipo di intervento', '{{tipo}}'), ('Tecnico manutentore', '{{tecnico}}'), ('Presidi verificati', '{{riepilogo}}')]
cols = (24, 96, 54, 70, 82, 54, 82.1)
doc = (
    TAB([462.1]) + '<tr style="height:56.7pt"><td class="c6"><p class="c1"><span class="c0">Rapporto di intervento sui presidi antincendio</span></p>'
    '<p class="c3"><span class="c2">Rapporto n. {{numero}} · {{tipo}} del {{data}}</span></p>'
    '<p class="c3"><span class="c4">Controllo e manutenzione secondo UNI 9994-1:2024 e D.M. 1 settembre 2021</span></p></td></tr></table>'
    '<p class="c7">&#8203;</p>'
    + TAB([130, 332.1]) + ''.join(f'<tr style="height:22pt">{cella("c13", "c1", "c2", k)}{cella("c16", "c15", "c14", v)}</tr>' for k, v in dati) + '</table>'
    '<p class="c7">&#8203;</p>'
    '<p class="c69" data-kn="1"><span class="c30">Presidi verificati</span></p>'
    + TAB(cols) + '<tr data-h="1" style="height:19.85pt">' + ''.join(cella('c6', 'c24', 'c2', h) for h in ('N.', 'Presidio', 'Matricola', 'Ubicazione', 'Operazioni eseguite', 'Esito', 'Note')) + '</tr>'
    '<tr data-loop="righe" style="height:19.85pt">' + ''.join(cella('c6' if k == 'n' else 'c71', 'c24', 'c25', '{{%s}}' % k) for k in ('n', 'presidio', 'matricola', 'ubicazione', 'operazioni', 'esito', 'note')) + '</tr></table>'
    '<div data-loop="note_blocco"><p class="c7">&#8203;</p><p class="c69" data-kn="1"><span class="c30">Note</span></p><p class="c33"><span class="c25">{{testo}}</span></p></div>'
    '<p class="c7">&#8203;</p>'
    + TAB([159.6, 152.9, 149.6]) + '<tr data-h="1" style="height:19.85pt">' + ''.join(cella('c6', 'c87', 'c2', h) for h in ('Nominativo', 'Funzione', 'Firma')) + '</tr>'
    '<tr style="height:34pt">' + cella('c71', 'c87', 'c19', '{{tecnico}}') + cella('c71', 'c87', 'c25', 'Tecnico manutentore') + '<td class="c71"><p class="c88">&#8203;</p></td></tr>'
    '<tr style="height:34pt">' + cella('c71', 'c87', 'c19', '{{firmatario}}') + cella('c71', 'c87', 'c25', 'Per il cliente') + '<td class="c71"><p class="c88">&#8203;</p></td></tr></table>'
)
out = ['<!-- generato da strumenti/post.py: stessa grafica del registro -->', style, f'<template id="m-doc">{doc}</template>']
for k in ('h_even', 'h_odd'):
    out.append(f'<template id="m-{k}">{tpl[k]}</template>')
    out.append(f'<template id="m-{k.replace("h_", "h2_")}">{tpl[k]}</template>')
for k in ('f_even', 'f_odd'):
    out.append(f'<template id="m-{k}">{piede(tpl[k])}</template>')
    out.append(f'<template id="m-{k.replace("f_", "f2_")}">{piede(tpl[k])}</template>')
open(os.path.join(D, 'rapportino.html'), 'w').write('\n'.join(out) + '\n')
print('ok')

# Rifiniture del modello HTML del registro e creazione del modello del rapportino
# Uso: python3 strumenti/d2h.py <registro estratto> site/registro/modello.html && python3 strumenti/post.py
#      python3 strumenti/d2h.py <rapportino estratto> site/registro/rapportino.html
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
# --- ogni sezione numerata (e la pagina 2) comincia su una pagina nuova con il suo riquadro "Sistema di gestione"
doc_i = s.index('<template id="m-doc">'); fine = s.index('</template>', doc_i)
occ = [doc_i + m.start() for m in re.finditer('Sistema di Gestione della Salute', s[doc_i:fine])][1:]
for k in reversed(occ):
    t0 = s.rfind('<table', 0, k)
    if not s[:t0].endswith('<div class="pb"></div>'): s = s[:t0] + '<div class="pb"></div>' + s[t0:]
# --- niente evidenziatore giallo (tabella 6.1)
s = re.sub(r';?background:#(?:ff0|FFFF00|ffff00)\b', '', s)
# --- Allegato III: spazio tra la scheda di un controllo e la successiva
a = s.index('data-loop="controlli"'); t1 = s.index('<table class="wt" style="', a)
s = s[:t1] + s[t1:].replace('<table class="wt" style="', '<table class="wt" style="margin-bottom:12pt;', 1)
# --- schede degli addetti staccate tra loro
for m in reversed([m.start() for m in re.finditer('data-loop="addetti_antincendio"', s)]):
    t1 = s.find('<table class="wt" style="', m)
    if t1 > 0 and t1 - m < 300: s = s[:t1] + s[t1:].replace('<table class="wt" style="', '<table class="wt" style="margin-bottom:12pt;', 1)
# --- 5.3: numero e gruppo uniti sulle righe dello stesso gruppo
m = s.index('data-loop="interventi"'); t2 = s.rfind('<table class="wt"', 0, m)
s = s[:t2] + '<table data-unisci="0,1" ' + s[t2 + 7:]
# --- Allegato VI: la data è già in ogni riga, via la riga "Data:" in fondo
a = s.index('Osservazioni relative'); b = s.index('</table>', a)
seg = s[a:b]; seg = re.sub(r'<tr(?:(?!<tr).)*?>Data:</span>.*?</tr>', '', seg, count=1, flags=re.S)
s = s[:a] + seg + s[b:]
# --- piè di pagina: nome del file con revisione e data dell'ultima revisione
s = s.replace('29.04.01.Registro della manutenzione degli impianti antincendio_rev.17.0 del 02.01.2021', '{{nome_file}}')
# --- dichiarazione finale: "emesso in data" = data dell'ultima revisione (il testo resta com'è)
k = s.index('dichiara di aver elaborato ed emesso in data'); j = s.index('{{data_emissione}}', k)
s = s[:j] + '{{data_revisione}}' + s[j + len('{{data_emissione}}'):]
# --- copertina: numero di revisione nel riquadro "Revisione", la data a destra
o = '<span class="c2">Revisione</span></p></td><td class="c22"><p class="c24"><span class="c25">{{revisione}}'
if o not in s: raise SystemExit('revisione')
s = s.replace(o, '<span class="c2">Revisione n. {{rev_n}}</span></p></td><td class="c22"><p class="c24"><span class="c25">{{data_revisione}}')
# --- verbale: pagine totali del documento, allegati compresi
o = ' pagine (allegati esclusi) viene'
if o not in s: raise SystemExit('allegati')
s = s.replace(o, ' pagine viene')
open(os.path.join(D, 'modello.html'), 'w').write(s)

# il modello del rapportino si genera dal suo Word con d2h.py (vedi istruzioni in testa)
print('ok')

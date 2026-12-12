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
open(os.path.join(D, 'modello.html'), 'w').write(s)

# il modello del rapportino si genera dal suo Word con d2h.py (vedi istruzioni in testa)
print('ok')

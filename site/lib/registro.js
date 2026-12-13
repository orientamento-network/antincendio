/* Sicurtech · Registro antincendio
   Ricostruisce il registro dal modello /registro/modello.html (generato dal Word dello studio, stessa grafica)
   e lo impagina in fogli A4 con sfondo, intestazioni, piè di pagina e indice.
   Uso: const w = REGISTRO.finestra();  ...  await REGISTRO.apri(w, dati)
   La finestra va aperta subito al clic (altrimenti il browser la blocca), poi si riempie. */
(function () {
  const MM = 'mm';
  // margini del Word (twip → mm): dispari = banda a destra, pari = banda a sinistra (margini speculari)
  const G = { int: 15.01, est: 33.0, top1: 20.0, top2: 15.01, bottom: 30.0, header: 4.0, footer: 25.0 };
  const CSS = `img.firma{display:inline-block;max-height:13mm;max-width:42mm;vertical-align:middle;mix-blend-mode:multiply}tr.lr img.firma{max-height:7mm;max-width:30mm}p.fsopra{height:0;margin:0;padding:0;position:relative;overflow:visible}p.fsopra:has(img){height:8mm}p.fsopra img.firma{position:absolute;left:50%;transform:translateX(-50%);bottom:-3.4mm;max-height:13mm;max-width:58mm;z-index:1}
@page{size:A4;margin:0}
html,body{margin:0;padding:0}
body{background:#e9ecef;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:Verdana,'DejaVu Sans',sans-serif}
.bar{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:center;padding:10px;background:#1f2a44;color:#fff;font:14px system-ui,sans-serif}
.bar button{font:600 14px system-ui,sans-serif;padding:9px 16px;border-radius:8px;border:0;background:#c42424;color:#fff;cursor:pointer}
.bar button.s{background:#fff;color:#1f2a44}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;background:#fff;margin:12px auto;box-shadow:0 2px 10px rgba(0,0,0,.15);break-after:page;page-break-after:always}
.page:last-child{break-after:auto;page-break-after:auto}
.bg{position:absolute;left:0;top:0;width:210mm;height:297mm;z-index:0}
.bd,.hd,.ft{position:absolute;z-index:1}
.bd{overflow:visible}
.hd p,.ft p,.bd p{orphans:1;widows:1}
p{margin:0}
table.wt{border-collapse:collapse;table-layout:fixed}
table.wt td{word-wrap:break-word;overflow-wrap:break-word}
tr.lr>td{padding-left:3pt!important;padding-right:3pt!important}
tr.lr>td:first-child{white-space:nowrap}
tr.lr>td{vertical-align:middle!important}
tr.lr>td p{margin-top:0!important;margin-bottom:0!important}
.tab{display:inline-block;width:1.2em}
p.toc{display:flex;align-items:baseline}
p.toc .tt{flex:0 1 auto}
p.toc .dd{flex:1 1 auto;border-bottom:1.2px dotted currentColor;margin:0 3px;transform:translateY(-3px);min-width:10px}
p.toc .nn{display:inline-block}
#wait{font:15px system-ui,sans-serif;text-align:center;padding:60px;color:#444}
@media print{body{background:none}.bar{display:none}.page{margin:0;box-shadow:none}}
`;
  const cache = {};
  async function modello(nome) {
    if (!cache[nome]) cache[nome] = fetch('/registro/' + nome + '.html?v=18').then(r => { if (!r.ok) throw new Error('modello non trovato'); return r.text() }).catch(e => { delete cache[nome]; throw e });
    return cache[nome];
  }
  function finestra() {
    const w = window.open('', '_blank');
    if (!w) return null;
    w.document.write('<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Registro antincendio</title></head><body><div id="wait" style="font:15px system-ui,sans-serif;text-align:center;padding:60px;color:#444">Preparazione del registro…</div></body></html>');
    w.document.close();
    return w;
  }
  // ---- compilazione del modello: cicli data-loop e segnaposto {{campo}} ----
  function compila(root, dati) {
    const loops = [...root.querySelectorAll('[data-loop]')].filter(el => !(el.parentElement && el.parentElement.closest('[data-loop]')));
    for (const el of loops) {
      const lista = Array.isArray(dati[el.dataset.loop]) ? dati[el.dataset.loop] : [];
      for (const item of lista) {
        const c = el.cloneNode(true); c.removeAttribute('data-loop'); if (c.tagName === 'TR') c.classList.add('lr');
        compila(c, Object.assign({}, dati, item));
        if (el.tagName === 'DIV') { while (c.firstChild) el.parentNode.insertBefore(c.firstChild, el) }
        else el.parentNode.insertBefore(c, el);
      }
      el.remove();
    }
    const tw = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodi = []; while (tw.nextNode()) if (tw.currentNode.nodeValue.includes('{{')) nodi.push(tw.currentNode);
    // un segnaposto il cui valore è un'immagine (firma in PNG) diventa un'immagine
    // '@f:<id>' = firma presa dall'elenco dati.firme_tec (così ogni firma è salvata una volta sola)
    const vf = v => typeof v === 'string' && v.startsWith('@f:') ? ((dati.firme_tec || {})[v.slice(3)] || '') : v;
    const img = v => typeof (v = vf(v)) === 'string' && /^data:image\//.test(v);
    for (const n of nodi) {
      if (!/\{\{(\w+)\}\}/.test(n.nodeValue) || ![...n.nodeValue.matchAll(/\{\{(\w+)\}\}/g)].some(m => img(dati[m[1]]))) { n.nodeValue = n.nodeValue.replace(/\{\{(\w+)\}\}/g, (_, k) => dati[k] == null ? '' : String(vf(dati[k]))); continue }
      const fr = n.ownerDocument.createDocumentFragment();
      n.nodeValue.split(/(\{\{\w+\}\})/).forEach(p => { const m = p.match(/^\{\{(\w+)\}\}$/); if (m && img(dati[m[1]])) { const im = n.ownerDocument.createElement('img'); im.className = 'firma'; im.alt = 'Firma'; im.src = vf(dati[m[1]]); fr.appendChild(im) } else fr.appendChild(n.ownerDocument.createTextNode(m ? (dati[m[1]] == null ? '' : String(vf(dati[m[1]]))) : p)) });
      n.parentNode.replaceChild(fr, n);
    }
  }
  // attende il caricamento delle immagini (al massimo 8 secondi)
  const immagini = el => Promise.race([Promise.all([...el.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.addEventListener('load', r); i.addEventListener('error', r) }))), new Promise(r => setTimeout(r, 8000))]);
  async function apri(w, dati, opz = {}) {
    if (!w || w.closed) throw new Error('finestra chiusa');
    const html = await modello(opz.modello || 'modello');
    const d = w.document;
    d.open();
    d.write(`<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><base href="${location.origin}/registro/"><title>${(opz.titolo || 'Registro antincendio').replace(/[<&]/g, '')}</title><style>${CSS}</style></head><body><div class="bar"><span>${opz.nota || ''}</span><button id="stampa">Scarica PDF / Stampa</button><button class="s" id="chiudi">Chiudi</button></div><div id="wait">Impaginazione…</div><div id="fogli"></div><div id="src" style="position:absolute;left:-9999px;top:0;width:200mm"></div>${html}</body></html>`);
    d.close();
    for (let i = 0; i < 60 && d.readyState === 'loading'; i++) await new Promise(r => setTimeout(r, 50));
    if (d.fonts && d.fonts.ready) await d.fonts.ready;
    const T = id => d.importNode(d.getElementById('m-' + id).content, true);
    const src = d.getElementById('src');
    src.appendChild(T('doc'));
    compila(src, dati);
    // celle delle righe compilate: via i paragrafi vuoti in più (il testo resta centrato in verticale)
    for (const td of src.querySelectorAll('tr.lr>td')) { const ps = [...td.children].filter(x => x.tagName === 'P'); if (ps.length > 1) ps.filter(p => !p.textContent.replace(/[\s\u200b]/g, '')).forEach(p => p.remove()) }
    // tabelle con colonne da unire: le celle vuote si uniscono a quella piena sopra (es. numero e gruppo nel 5.3)
    for (const t of src.querySelectorAll('table[data-unisci]')) {
      const cols = t.dataset.unisci.split(',').map(Number).sort((a, b) => b - a), righe = [...t.rows].filter(r => r.classList.contains('lr'));
      for (const c of cols) { let su = null; for (const r of righe) { const td = r.cells[c]; if (!td) { su = null; continue } if (!td.textContent.replace(/[\s\u200b]/g, '') && su) { su.rowSpan += 1; td.remove() } else su = td } }
      for (const r of righe) for (const td of r.cells) td.style.verticalAlign = 'middle';
    }
    // immagini caricate prima di misurare
    await immagini(src);
    const fogli = d.getElementById('fogli');
    const pagine = [];
    let cur = null, sect = 1;
    function nuova() {
      const n = pagine.length + 1, dispari = n % 2 === 1;
      const left = dispari ? G.int : G.est, right = dispari ? G.est : G.int, top = sect === 1 ? G.top1 : G.top2;
      const pg = d.createElement('div'); pg.className = 'page';
      pg.innerHTML = `<img class="bg" src="img/${dispari ? 'pag-dispari' : 'pag-pari'}.jpg" alt="">
        <div class="hd" style="left:${left}${MM};right:${right}${MM};top:${G.header}${MM}"></div>
        <div class="bd" style="left:${left}${MM};right:${right}${MM};top:${top}${MM};bottom:${G.bottom}${MM}"></div>
        <div class="ft" style="left:${left}${MM};right:${right}${MM};bottom:${G.footer}${MM}"></div>`;
      fogli.appendChild(pg);
      cur = { pg, bd: pg.querySelector('.bd'), n, sect, dispari };
      pagine.push(cur);
      return cur;
    }
    // margine di sicurezza (circa 6 mm): in stampa il browser va a capo in modo leggermente diverso dallo schermo
    const sta = () => { const l = cur.bd.lastElementChild; return !l || l.offsetTop + l.offsetHeight <= cur.bd.clientHeight - 22 };
    const vuota = () => ![...cur.bd.children].some(x => x.textContent.replace(/[\s\u200b]/g, '') || x.querySelector('img,table'));
    const legato = el => el && el.dataset && (el.dataset.kn || el.dataset.toc || (el.tagName === 'P' && !el.querySelector('.nl') && /:\s*$/.test(el.textContent) && el.textContent.trim().length < 70));
    function sposta(node) {
      // porta il blocco sulla pagina successiva insieme ai titoli (e alle righe "Controllo:", "Sorveglianza:") che lo precedono
      const carry = [];
      while (cur.bd.lastElementChild && legato(cur.bd.lastElementChild) && cur.bd.children.length > carry.length + 1) {
        const x = cur.bd.lastElementChild; carry.unshift(x); x.remove();
      }
      nuova(); carry.forEach(c => cur.bd.appendChild(c)); cur.bd.appendChild(node);
    }
    // divide un paragrafo lungo: la parte che entra resta qui, il resto va alla pagina dopo
    function dividi(p) {
      if (p.tagName !== 'P' || legato(p) || p.querySelector('img')) return false;
      const testi = []; const tw = d.createTreeWalker(p, NodeFilter.SHOW_TEXT); let tot = 0;
      while (tw.nextNode()) { testi.push([tw.currentNode, tot]); tot += tw.currentNode.nodeValue.length }
      if (tot < 200) return false;
      const punto = k => { for (let i = testi.length - 1; i >= 0; i--) if (testi[i][1] <= k) return [testi[i][0], Math.min(k - testi[i][1], testi[i][0].nodeValue.length)] };
      const parte = (da, a) => { const r = d.createRange(); if (da === null) r.setStart(p, 0); else r.setStart(...punto(da)); if (a === null) r.setEnd(p, p.childNodes.length); else r.setEnd(...punto(a)); const q = p.cloneNode(false); q.appendChild(r.cloneContents()); return q };
      const giu = k => { const t = testi.map(x => x[0].nodeValue).join(''); while (k > 0 && !/\s/.test(t[k - 1])) k--; return k };
      p.remove();
      let lo = 0, hi = tot;
      while (hi - lo > 8) { const m = (lo + hi) >> 1, q = parte(null, giu(m)); q.style.marginBottom = '0'; cur.bd.appendChild(q); const ok = sta(); q.remove(); if (ok) lo = m; else hi = m }
      const k = giu(lo);
      if (k < 120 || tot - k < 60) { cur.bd.appendChild(p); return false }
      const p1 = parte(null, k), p2 = parte(k, null);
      p1.style.marginBottom = '0'; if (getComputedStyle(p).textAlign === 'justify') p1.style.textAlignLast = 'justify';
      p2.style.marginTop = '0'; p2.style.textIndent = '0'; p2.querySelectorAll('.nl').forEach(x => x.style.visibility = 'hidden');
      cur.bd.appendChild(p1); nuova(); cur.bd.appendChild(p2);
      if (!sta()) { p2.remove(); if (!dividi(p2)) cur.bd.appendChild(p2) }
      return true;
    }
    function tabella(t) {
      const righe = [...t.rows], testa = [];
      for (const r of righe) { if (r.dataset.h) testa.push(r); else break }
      // tabelle con righe ripetute: l'intestazione sopra la prima riga si ripete anche sulle pagine dopo
      if (!testa.length && righe.some(r => r.classList.contains('lr'))) for (const r of righe) { if (r.classList.contains('lr')) break; testa.push(r) }
      const corpo = righe.slice(testa.length);
      let tb = t.tBodies[0] || t; const inizio = t;
      corpo.forEach(r => r.remove());
      if (!sta()) { t.remove(); sposta(t) }
      let messe = 0;
      for (const r of corpo) {
        tb.appendChild(r);
        if (sta()) { messe++; continue }
        r.remove();
        // non lasciare in fondo alla pagina solo la prima riga della tabella: si sposta tutta
        if (t === inizio && messe <= 1 && cur.bd.firstElementChild !== t) {
          const giaMesse = [...tb.rows].slice(testa.length); giaMesse.forEach(x => x.remove());
          t.remove(); sposta(t); giaMesse.forEach(x => tb.appendChild(x)); tb.appendChild(r); messe = giaMesse.length + 1; if (sta()) continue;
          r.remove(); messe--;
        }
        // nuova pagina con la stessa tabella e l'eventuale riga d'intestazione ripetuta
        const t2 = t.cloneNode(false); const cg = t.querySelector('colgroup'); if (cg) t2.appendChild(cg.cloneNode(true));
        const tb2 = d.createElement('tbody'); t2.appendChild(tb2);
        testa.forEach(h => tb2.appendChild(h.cloneNode(true)));
        nuova(); cur.bd.appendChild(t2);
        tb2.appendChild(r); t = t2; tb = tb2; messe = 1;
      }
    }
    function indice(box) {
      const st = JSON.parse(d.getElementById('m-toc').textContent || '{}');
      const voci = [];
      for (const p of pagine) for (const h of p.bd.querySelectorAll('[data-toc]')) {
        const tutto = h.textContent.replace(/\u200b/g, '').replace(/\s+/g, ' ').trim();
        const m = /^(\d+(?:\.\d+)*\.?)\s*(.*)$/.exec(tutto);
        const num = m ? m[1] : '', txt = m ? m[2] : tutto;
        if (txt) voci.push({ l: h.dataset.toc, num, txt, pag: p.n });
      }
      box.innerHTML = voci.map(v => {
        const s = st['Sommario' + v.l] || ['', ''];
        return `<p class="toc ${s[0]}"><span class="tt ${s[1]}"><span class="nn" style="min-width:${v.l === '1' ? 28.35 : 33}pt">${v.num}</span>${v.txt.replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;')}</span><span class="dd ${s[1]}"></span><span class="${s[1]}">${v.pag}</span></p>`;
      }).join('');
      return box;
    }
    nuova();
    for (const node of [...src.childNodes]) {
      if (node.nodeType !== 1) continue;
      if (node.classList.contains('pb')) { if (!vuota()) nuova(); else cur.bd.innerHTML = ''; continue }
      if (node.classList.contains('sect')) { sect = 2; nuova(); continue }
      if (node.id === 'toc') {
        const voci = indice(node).children;
        for (const v of [...voci]) { v.remove(); const p = v; cur.bd.appendChild(p); if (!sta()) { p.remove(); nuova(); cur.bd.appendChild(p) } }
        continue;
      }
      cur.bd.appendChild(node);
      if (sta()) continue;
      // tabelle con celle unite (5.3): si spostano intere sulla pagina dopo, senza spezzare i gruppi
      if (node.tagName === 'TABLE' && node.dataset.unisci && !vuota()) { node.remove(); sposta(node); if (sta()) continue; node.remove(); cur.bd.appendChild(node) }
      if (node.tagName === 'TABLE') { tabella(node); continue }
      if (node.tagName === 'P' && !node.textContent.replace(/[\s\u200b]/g, '') && !node.querySelector('img')) { node.remove(); continue }
      if (dividi(node)) continue;
      if (node.parentNode) node.remove();
      if (vuota()) { cur.bd.appendChild(node); continue }
      sposta(node);
    }
    // pagine vuote in coda (es. interruzione finale)
    const vuoto = el => !el.textContent.replace(/[\s\u200b]/g, '') && !el.querySelector('img,table');
    while (pagine.length > 1 && vuoto(pagine[pagine.length - 1].bd)) { pagine.pop().pg.remove() }
    const tot = pagine.length;
    // pagine del registro esclusi gli allegati (per il verbale)
    let pa = 0, pv = 0;
    for (const p of pagine) for (const h of p.bd.querySelectorAll('[data-toc="1"]')) {
      if (!pa && /allegati/i.test(h.textContent)) pa = p.n;
      if (!pv && /verbale/i.test(h.textContent)) pv = p.n;
    }
    const senzaAll = pa && pv > pa ? tot - (pv - pa) : tot;
    for (const p of pagine) {
      const hk = (p.sect === 1 ? 'h_' : 'h2_') + (p.dispari ? 'odd' : 'even'), fk = (p.sect === 1 ? 'f_' : 'f2_') + (p.dispari ? 'odd' : 'even');
      const hd = p.pg.querySelector('.hd'), ft = p.pg.querySelector('.ft');
      hd.appendChild(T(hk)); ft.appendChild(T(fk));
      compila(hd, dati); compila(ft, dati);
      // piè di pagina: testo a sinistra, "Pagina X di Y" allineato a destra (come la tabulazione di Word), senza sforare
      for (const q of ft.querySelectorAll('p')) {
        const tabs = q.querySelectorAll('.tab'); if (!tabs.length) continue;
        const ultimo = tabs[tabs.length - 1], sx = d.createElement('span'), dx = d.createElement('span');
        let dopo = false, rientro = 0, inizio = true; const ri = parseFloat(getComputedStyle(q).textIndent) || 0;
        for (const n of [...q.childNodes]) {
          // tabulazioni prima del testo = rientro (tabulazione predefinita di Word: 1,25 cm), come nel Word
          if (inizio && n !== ultimo && n.classList && n.classList.contains('tab')) { rientro += 12.5; n.remove(); continue }
          if (n.textContent.trim()) inizio = false; if (n === ultimo) { dopo = true; n.remove(); continue } if (n.classList && n.classList.contains('tab')) { n.remove(); continue } (dopo ? dx : sx).appendChild(n) }
        sx.style.cssText = 'flex:1 1 auto;min-width:0;text-align:left;padding-left:calc(' + rientro + 'mm + ' + ri + 'px)'; dx.style.cssText = 'flex:0 0 auto;white-space:nowrap;padding-left:8pt';
        q.append(sx, dx); q.style.display = 'flex'; q.style.alignItems = 'baseline'; q.style.textIndent = '0';
      }
      ft.querySelectorAll('.f-page').forEach(e => e.textContent = p.n);
      ft.querySelectorAll('.f-numpages').forEach(e => e.textContent = tot);
    }
    fogli.querySelectorAll('.f-pagine').forEach(e => e.textContent = tot);
    // il numero di pagine del verbale: segnaposto speciale
    const tw = d.createTreeWalker(fogli, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) if (tw.currentNode.nodeValue.includes('§PAGINE§')) tw.currentNode.nodeValue = tw.currentNode.nodeValue.replace('§PAGINE§', tot);
    src.remove(); d.getElementById('wait').remove();
    d.getElementById('stampa').onclick = () => w.print();
    d.getElementById('chiudi').onclick = () => w.close();
    await immagini(fogli);
    if (opz.stampa !== false) setTimeout(() => w.print(), 300);
    return { pagine: tot, senzaAllegati: senzaAll };
  }
  // i = intervento; x = { cliente, intest:{via,cap}, T (tipi), numLab, OPS, esiti, cap(pid), tecnico }
  function datiRapportino(i, x) {
    const rr = (i.righe || []).slice().sort((a, b) => String(x.numLab(a)).localeCompare(String(x.numLab(b)), undefined, { numeric: true }));
    const n = k => rr.filter(r => r.esito === k).length, c = x.cliente || {};
    const it = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
    const rie = [n('conforme') + ' conformi', n('non conforme') + ' non conformi', n('sostituito') && n('sostituito') + ' sostituiti', n('rimosso') && n('rimosso') + ' rimossi'].filter(Boolean).join(', ');
    return {
      ragione_sociale: (x.intest && x.intest.ragione) || c.nome || '', intest_indirizzo: (x.intest && x.intest.via) || c.indirizzo || '', intest_cap_citta: (x.intest && x.intest.cap) || '',
      numero: x.numero ? String(x.numero).padStart(2, '0') : '',
      cliente: c.nome || '', indirizzo: c.indirizzo || '', data: it(i.data), data_pt: it(i.data).replace(/\//g, '.'), tipo: i.tipo || 'Intervento', tecnico: x.tecnico || '', firmatario: i.firm || '', firma_tecnico: x.firmaTec || '', firma_cliente: x.firmaCli || '',
      riepilogo: rr.length + (rr.length === 1 ? ' presidio' : ' presidi') + ': ' + rie,
      righe: rr.map(r => { const cap = x.cap ? x.cap(r.pid) : ''; return {
        n: x.numLab(r), presidio: ((x.T[r.tipo] && x.T[r.tipo].nome) || r.tipo || '') + (cap ? ' ' + cap : ''), matricola: r.matricola || '—', ubicazione: r.ubic || '',
        operazioni: r.esito === 'sostituito' ? 'Sostituzione' : r.esito === 'rimosso' ? 'Rimozione' : (r.ops || []).map(k => x.OPS[k] || k).join(', '),
        esito: (x.esiti[r.esito] || r.esito || '') + (r.esito === 'non conforme' ? ' – fuori servizio' : ''),
        scadenza: (() => { const t = x.T[r.tipo] || {}; if (!t.ctrl || r.esito === 'rimosso' || r.esito === 'sostituito' || !i.data) return ''; const [y, m] = i.data.split('-').map(Number); return it(new Date(Date.UTC(y, m - 1 + (+t.ctrl) + 1, 0)).toISOString().slice(0, 10)) })(),
        note: [r.note, r.nuovaMatr ? 'Nuovo presidio matr. ' + r.nuovaMatr : ''].filter(Boolean).join(' ') } }),
      note_blocco: i.note ? [{ testo: i.note }] : [],
    };
  }
  // PDF da allegare alle mail e da archiviare: il documento si impagina in una cornice nascosta come a schermo,
  // poi ogni pagina si ridisegna nel PDF come testo vero (nitido, leggero, selezionabile) con le stesse posizioni:
  // sfondi, bordi, immagini e ogni parola esattamente dove il browser l'ha messa.
  const caricati = {};
  const carica = src => caricati[src] || (caricati[src] = new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => ko(new Error('Libreria PDF non caricata')); document.head.appendChild(sc) }));
  const FONTI = { normal: 'DejaVuSans', bold: 'DejaVuSans-Bold', italic: 'DejaVuSans-Oblique', bolditalic: 'DejaVuSans-BoldOblique' };
  let fontiB64 = null;
  const fonti = () => fontiB64 || (fontiB64 = Promise.all(Object.entries(FONTI).map(async ([st, n]) => {
    const r = await fetch('/lib/fonti/' + n + '.ttf'); if (!r.ok) throw new Error('Caratteri PDF non caricati');
    const u = new Uint8Array(await r.arrayBuffer()); let bin = ''; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return [st, n, btoa(bin)];
  })).catch(e => { fontiB64 = null; throw e }));
  const rgb = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); if (v.length > 3 && v[3] === 0) return null; return v.slice(0, 3) };
  async function immagine(img, cache) {
    if (cache.has(img.src)) return cache.get(img.src);
    let url = img.src, fmt = 'PNG';
    if (/^data:image\/jpe?g/i.test(url)) fmt = 'JPEG';
    else if (!/^data:image\/png/i.test(url)) {
      const jpg = /\.jpe?g(\?|$)/i.test(url), c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d'); if (jpg) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height) } g.drawImage(img, 0, 0);
      url = jpg ? c.toDataURL('image/jpeg', .85) : c.toDataURL('image/png'); if (jpg) fmt = 'JPEG';
    }
    const x = { url, fmt, alias: 'im' + cache.size }; cache.set(img.src, x); return x;
  }
  async function disegna(doc, pag, win, cache) {
    const P = pag.getBoundingClientRect(), k = 210 / P.width, X = v => (v - P.left) * k, Y = v => (v - P.top) * k;
    const visibile = el => { const cs = win.getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0 };
    const tutti = [pag, ...pag.querySelectorAll('*')].filter(el => !el.closest('script,style,template'));
    const fondo = el => el.tagName === 'IMG' && (el.classList.contains('bg') || (/absolute|fixed/.test(win.getComputedStyle(el).position) && parseInt(win.getComputedStyle(el).zIndex) < 0));
    const img = async el => {
      if (!el.complete || !el.naturalWidth || !visibile(el)) return;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      try { const im = await immagine(el, cache); doc.addImage(im.url, im.fmt, X(r.left), Y(r.top), r.width * k, r.height * k, im.alias, 'FAST') } catch (_) { /* immagine non leggibile: si salta */ }
    };
    // 0) immagine di sfondo della pagina (grafica dello studio)
    for (const el of tutti) if (fondo(el)) await img(el);
    // 1) sfondi
    for (const el of tutti) {
      const cs = win.getComputedStyle(el), c = rgb(cs.backgroundColor); if (!c || el === pag) continue;
      for (const r of el.getClientRects()) if (r.width && r.height) { doc.setFillColor(...c); doc.rect(X(r.left), Y(r.top), r.width * k, r.height * k, 'F') }
    }
    // 2) bordi (le tabelle a bordi uniti mettono la linea a cavallo del bordo della cella)
    for (const el of tutti) {
      const cs = win.getComputedStyle(el); if (cs.display === 'inline' && el.tagName !== 'IMG') { /* bordi inline rari: si disegnano lo stesso */ }
      const r = el.getBoundingClientRect(); if (!r.width && !r.height) continue;
      const uniti = /^(TD|TH)$/.test(el.tagName) && win.getComputedStyle(el.closest('table')).borderCollapse === 'collapse';
      for (const [lato, o] of [['Top', 'h'], ['Bottom', 'h'], ['Left', 'v'], ['Right', 'v']]) {
        const w = parseFloat(cs['border' + lato + 'Width']) || 0, st = cs['border' + lato + 'Style'], c = rgb(cs['border' + lato + 'Color']);
        if (!w || !c || st === 'none' || st === 'hidden') continue;
        doc.setFillColor(...c);
        const sp = w * k, off = uniti ? -w / 2 : 0;
        if (lato === 'Top') doc.rect(X(r.left + (uniti ? -w / 2 : 0)), Y(r.top + off), (r.width + (uniti ? w : 0)) * k, sp, 'F');
        else if (lato === 'Bottom') doc.rect(X(r.left + (uniti ? -w / 2 : 0)), Y(r.bottom - w - off), (r.width + (uniti ? w : 0)) * k, sp, 'F');
        else if (lato === 'Left') doc.rect(X(r.left + off), Y(r.top + (uniti ? -w / 2 : 0)), sp, (r.height + (uniti ? w : 0)) * k, 'F');
        else doc.rect(X(r.right - w - off), Y(r.top + (uniti ? -w / 2 : 0)), sp, (r.height + (uniti ? w : 0)) * k, 'F');
      }
    }
    // 3) immagini (firme, loghi, caselle)
    for (const el of tutti) if (el.tagName === 'IMG' && !fondo(el)) await img(el);
    // 4) testo, parola per parola, alla posizione esatta
    const base = new Map();
    const linea = (cs) => { // posizione della linea di base dentro il riquadro del testo, misurata dal browser
      const key = cs.fontFamily + '|' + cs.fontWeight + '|' + cs.fontStyle;
      if (base.has(key)) return base.get(key);
      const d = pag.ownerDocument, sp = d.createElement('span'), ib = d.createElement('span');
      sp.style.cssText = `position:absolute;left:0;top:0;white-space:nowrap;font-family:${cs.fontFamily};font-weight:${cs.fontWeight};font-style:${cs.fontStyle};font-size:100px;line-height:normal`;
      sp.textContent = 'Hx'; ib.style.cssText = 'display:inline-block;width:1px;height:0;vertical-align:baseline'; sp.appendChild(ib); d.body.appendChild(sp);
      const rr = d.createRange(); rr.selectNodeContents(sp.firstChild); const t = rr.getBoundingClientRect();
      const v = (ib.getBoundingClientRect().top - t.top) / (t.height || 1); sp.remove(); base.set(key, v); return v;
    };
    const tw = pag.ownerDocument.createTreeWalker(pag, NodeFilter.SHOW_TEXT);
    const rng = pag.ownerDocument.createRange();
    const ptmm = 25.4 / 72;
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const el = n.parentElement; if (!el || el.closest('script,style,template') || !/\S/.test(n.data.replace(/​/g, ''))) continue;
      const cs = win.getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const col = rgb(cs.color); if (!col) continue;
      const px = parseFloat(cs.fontSize), pt = px * k / ptmm, bold = (parseInt(cs.fontWeight) || 400) >= 600, ital = cs.fontStyle !== 'normal';
      const st = bold && ital ? 'bolditalic' : bold ? 'bold' : ital ? 'italic' : 'normal';
      const sc = cs.fontVariantCaps === 'small-caps' || cs.fontVariant.includes('small-caps'), tt = cs.textTransform, bl = linea(cs);
      const und = (cs.textDecorationLine || cs.textDecoration || '').includes('underline');
      doc.setTextColor(...col);
      const re = /[^\s​]+/g; let m;
      while ((m = re.exec(n.data))) {
        rng.setStart(n, m.index); rng.setEnd(n, m.index + m[0].length);
        const rs = [...rng.getClientRects()].filter(r => r.width > 0); if (!rs.length) continue;
        const r = rs[0];
        if (r.right < P.left || r.left > P.right || r.bottom < P.top || r.top > P.bottom) continue;
        let w = m[0];
        if (tt === 'uppercase') w = w.toUpperCase(); else if (tt === 'lowercase') w = w.toLowerCase(); else if (tt === 'capitalize' && (m.index === 0 || /\s/.test(n.data[m.index - 1]))) w = w[0].toUpperCase() + w.slice(1);
        // pezzi: con il maiuscoletto le minuscole diventano maiuscole più piccole
        const pezzi = []; if (sc) { for (const ch of w) { const pic = ch !== ch.toUpperCase(); const t = pic ? ch.toUpperCase() : ch, z = pic ? .7 : 1; const u = pezzi[pezzi.length - 1]; if (u && u.z === z) u.t += t; else pezzi.push({ t, z }) } } else pezzi.push({ t: w, z: 1 });
        doc.setFont('dv', st);
        let nat = 0, nch = 0; for (const q of pezzi) { q.w = doc.getStringUnitWidth(q.t) * pt * q.z * ptmm; nat += q.w; nch += [...q.t].length }
        const larg = r.width * k, cs2 = nch ? Math.max(-0.4, Math.min(0.6, (larg - nat) / nch)) : 0;
        const y = Y(r.top + r.height * bl);
        let x = X(r.left);
        for (const q of pezzi) { doc.setFontSize(pt * q.z); doc.text(q.t, x, y, { charSpace: cs2, baseline: 'alphabetic' }); x += q.w + cs2 * [...q.t].length }
        if (und) { doc.setDrawColor(...col); doc.setLineWidth(Math.max(.15, px * k * .06)); doc.line(X(r.left), y + px * k * .12, X(r.right), y + px * k * .12) }
      }
    }
  }
  async function pdf(dati, opz = {}) {
    await carica('/lib/jspdf.umd.min.js');
    const ff = await fonti();
    const fr = document.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
    fr.style.cssText = 'position:fixed;left:-12000px;top:0;width:1000px;height:1400px;border:0';
    document.body.appendChild(fr);
    try {
      await apri(fr.contentWindow, dati, Object.assign({}, opz, { stampa: false }));
      const d = fr.contentDocument, win = fr.contentWindow;
      try { await d.fonts.ready } catch (_) { /* */ }
      await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok })));
      const pagine = [...d.querySelectorAll('.page')];
      const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
      for (const [st, n, b] of ff) { doc.addFileToVFS(n + '.ttf', b); doc.addFont(n + '.ttf', 'dv', st) }
      doc.setProperties({ title: opz.titolo || 'Documento', creator: 'Sicurtech · Orientamento Group s.r.l.' });
      const cache = new Map();
      for (let k = 0; k < pagine.length; k++) {
        if (k) doc.addPage();
        await disegna(doc, pagine[k], win, cache);
        if (opz.avanz) opz.avanz(k + 1, pagine.length);
        await new Promise(ok => setTimeout(ok, 0));
      }
      return { blob: doc.output('blob'), pagine: pagine.length };
    } finally { fr.remove() }
  }
  window.REGISTRO = { finestra, apri, datiRapportino, pdf };
})();

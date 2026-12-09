/* Sicurtech Antincendio · nomi con iniziali maiuscole, codice fiscale (calcolo, controllo, lettura) ed elenco comuni */
(function () {
  const CFRE = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;
  const capWords = s => String(s || '').replace(/(^|[\s'’\-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const capName = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s && (s === s.toUpperCase() || s === s.toLowerCase())) s = s.toLowerCase(); return capWords(s); };
  const CFM = 'ABCDEHLMPRST', CFO = 'LMNPQRSTUV';
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
  const cons = s => s.replace(/[AEIOU]/g, ''), vow = s => s.replace(/[^AEIOU]/g, '');
  const sur = s => { s = norm(s); return (cons(s) + vow(s) + 'XXX').slice(0, 3); };
  const nam = s => { s = norm(s); const c = cons(s); return c.length >= 4 ? c[0] + c[2] + c[3] : (c + vow(s) + 'XXX').slice(0, 3); };
  const ODD = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
  const chk = s15 => { let t = 0; for (let i = 0; i < 15; i++) { const ch = s15[i], v = /\d/.test(ch) ? +ch : ch.charCodeAt(0) - 65; t += i % 2 ? v : ODD[v]; } return String.fromCharCode(65 + t % 26); };
  const ok = cf => CFRE.test(cf) && chk(cf.slice(0, 15)) === cf[15];
  const dig = s => s.replace(/[LMNPQRSTUV]/g, c => CFO.indexOf(c));
  function make(o, cod) { const d = new Date(o.nascita + 'T12:00:00'); if (!o.nascita || isNaN(d) || !cod || !o.sesso) return '';
    const s15 = sur(o.cognome) + nam(o.nome) + String(d.getFullYear()).slice(-2) + CFM[d.getMonth()] + String(d.getDate() + (o.sesso === 'F' ? 40 : 0)).padStart(2, '0') + cod; return s15 + chk(s15); }
  function read(cf) { if (!ok(cf)) return null; const yy = +dig(cf.slice(6, 8)), m = CFM.indexOf(cf[8]), dd = +dig(cf.slice(9, 11)), cod = cf[11] + dig(cf.slice(12, 15));
    const nowY = new Date().getFullYear() % 100, y = (yy > nowY ? 1900 : 2000) + yy, day = dd > 40 ? dd - 40 : dd; if (m < 0 || day < 1 || day > 31) return null;
    return { sesso: dd > 40 ? 'F' : 'M', nascita: y + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0'), cod }; }
  let COM = null, P = null;
  const load = () => P || (P = fetch('/comuni.json').then(r => r.json()).then(j => { COM = j.c.map(x => ({ cod: x[0], pr: x[1], n: x[2], a: x[3], k: norm(x[2]) })); return COM; }).catch(e => { P = null; throw e; }));
  const label = c => c.n + (c.pr === 'EE' ? ' (stato estero)' : ' (' + c.pr + ')');
  const byCod = cod => { if (!COM) return null; const l = COM.filter(c => c.cod === cod); return l.find(c => c.a) || l[0] || null; };
  const byLabel = t => { if (!COM || !t) return null; const m = t.match(/^(.*?)\s*\(([^)]*)\)\s*$/), n = norm(m ? m[1] : t), pr = m ? (/estero/i.test(m[2]) ? 'EE' : m[2].toUpperCase()) : ''; const l = COM.filter(c => c.k === n && (!pr || c.pr === pr)); return l.find(c => c.a) || l[0] || null; };
  const find = q => { q = norm(q); if (!q || !COM) return []; const a = [], b = []; for (const c of COM) { if (c.k.startsWith(q)) a.push(c); else if (c.k.includes(q)) b.push(c); } const sc = c => (c.a ? 0 : 2) + (c.pr === 'EE' ? 1 : 0); a.sort((x, y) => sc(x) - sc(y) || x.k.length - y.k.length); b.sort((x, y) => sc(x) - sc(y)); return a.concat(b).slice(0, 8); };
  // Controllo di coerenza: '' se va bene, altrimenti il messaggio
  function coerente(o) {
    if (!o.cf) return '';
    if (!ok(o.cf)) return 'Il codice fiscale non è valido: controlla di averlo scritto correttamente.';
    const r = read(o.cf);
    if (o.nascita && r.nascita !== o.nascita) return 'La data di nascita non corrisponde al codice fiscale.';
    if (o.sesso && r.sesso !== o.sesso) return 'Il sesso non corrisponde al codice fiscale.';
    const c = byLabel(o.luogo); if (o.luogo && COM && c && !COM.some(x => x.cod === r.cod && x.k === c.k && x.pr === c.pr)) return 'Il luogo di nascita non corrisponde al codice fiscale.';
    if (o.nome && o.cognome && o.cf.slice(0, 6) !== sur(o.cognome) + nam(o.nome)) return 'Nome e cognome non corrispondono al codice fiscale.';
    return '';
  }
  window.CF = { capWords, capName, ok, make, read, load, label, byCod, byLabel, find, coerente, get pronto() { return !!COM; } };
})();

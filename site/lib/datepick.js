/* Sicurtech Antincendio · calendario per i campi data, con la grafica del sito.
   Ogni <input type="date"> resta al suo posto (nascosto) con il valore in formato AAAA-MM-GG, così il resto del codice non cambia;
   accanto compare un campo gg/mm/aaaa con il calendario. */
(function () {
  const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  const GG = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
  const CSS = `
.dpw{position:relative;display:block;width:100%}
.dpw>.dpv{width:100%;padding-right:44px!important}
.dpw>.dpi{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:var(--mut);display:grid;place-items:center;cursor:pointer;padding:0;transition:background .2s,color .2s}
.dpw>.dpi:hover,.dpw.on>.dpi{background:color-mix(in srgb,var(--red) 12%,transparent);color:var(--red)}
.dpw>.dpi svg{width:18px;height:18px}
.dpw>.dpv:disabled+.dpi,.dpw>.dpv[readonly]+.dpi{display:none}
#dpop{position:fixed;z-index:9000;width:316px;max-width:calc(100vw - 16px);background:var(--card);color:var(--ink);border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.18),0 2px 8px rgba(0,0,0,.08);border:1px solid var(--line);padding:14px 14px 12px;font-family:Jost,system-ui,sans-serif;opacity:0;transform:translateY(-6px) scale(.98);transform-origin:top center;transition:opacity .18s ease,transform .25s cubic-bezier(.22,1,.36,1);pointer-events:none}
#dpop.on{opacity:1;transform:none;pointer-events:auto}
#dpop.su{transform-origin:bottom center}
#dpop .dph{display:flex;align-items:center;gap:6px;margin-bottom:8px}
#dpop .dpt{flex:1;border:0;background:transparent;color:var(--ink);font:500 17px/1.2 Jost,system-ui,sans-serif;text-align:left;padding:8px 10px;border-radius:12px;cursor:pointer;display:flex;align-items:center;gap:6px}
#dpop .dpt:hover{background:var(--bg)}
#dpop .dpt svg{width:14px;height:14px;color:var(--mut);transition:transform .25s}
#dpop.anni .dpt svg{transform:rotate(180deg)}
#dpop .dpn{width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--ink);cursor:pointer;display:grid;place-items:center;transition:background .2s}
#dpop .dpn:hover{background:var(--bg)}
#dpop .dpn svg{width:18px;height:18px}
#dpop .dpb{overflow:hidden}
#dpop .dpg{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
#dpop .dpg.va{animation:dp-in-r .28s cubic-bezier(.22,1,.36,1)}
#dpop .dpg.vi{animation:dp-in-l .28s cubic-bezier(.22,1,.36,1)}
@keyframes dp-in-r{from{opacity:0;transform:translateX(24px)}}
@keyframes dp-in-l{from{opacity:0;transform:translateX(-24px)}}
#dpop .dpw7{font-size:11px;letter-spacing:.12em;color:var(--mut);text-align:center;padding:4px 0 6px;font-weight:500}
#dpop .dpd{aspect-ratio:1;border:0;border-radius:50%;background:transparent;color:var(--ink);font:400 15px/1 Jost,system-ui,sans-serif;cursor:pointer;font-variant-numeric:tabular-nums;transition:background .15s,color .15s,transform .15s}
#dpop .dpd:hover{background:var(--bg)}
#dpop .dpd.fu{color:var(--mut);opacity:.45}
#dpop .dpd.we{color:var(--mut)}
#dpop .dpd.og{box-shadow:inset 0 0 0 1.5px var(--red);color:var(--redt);font-weight:500}
#dpop .dpd.se{background:var(--red);color:#fff;font-weight:500;box-shadow:0 4px 12px color-mix(in srgb,var(--red) 35%,transparent)}
#dpop .dpd.fo{outline:2px solid color-mix(in srgb,var(--red) 45%,transparent);outline-offset:1px}
#dpop .dpd:disabled{opacity:.25;cursor:default;background:transparent}
#dpop .dpm{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#dpop .dpm button{border:0;border-radius:14px;background:transparent;color:var(--ink);font:400 15px/1 Jost,system-ui,sans-serif;padding:12px 4px;cursor:pointer;transition:background .15s}
#dpop .dpm button:hover{background:var(--bg)}
#dpop .dpm button.se{background:var(--red);color:#fff;font-weight:500}
#dpop .dpy{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:10px;font-size:15px}
#dpop .dpf{display:flex;justify-content:space-between;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}
#dpop .dpf button{border:0;background:transparent;color:var(--ink);font:500 14px/1 Jost,system-ui,sans-serif;padding:9px 14px;border-radius:30px;cursor:pointer;transition:background .15s}
#dpop .dpf button:hover{background:var(--bg)}
#dpop .dpf .dpo{color:var(--redt)}
@media (prefers-reduced-motion:reduce){#dpop,#dpop *{animation:none!important;transition:none!important}}`;
  const IC = {
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    sx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    dx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    giu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  };
  const P = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const daIso = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 ? d : null; };
  const vedi = s => { const d = daIso(s); return d ? pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() : ''; };
  // gg/mm/aaaa, g/m/aa, ggmmaaaa, gg.mm.aaaa, gg-mm-aaaa
  function leggi(t) {
    t = (t || '').trim(); if (!t) return '';
    let g, m, a; const s = t.match(/^(\d{1,2})[\/.\-\s](\d{1,2})[\/.\-\s](\d{2}|\d{4})$/);
    if (s) [g, m, a] = [+s[1], +s[2], s[3]]; else if (/^\d{8}$/.test(t)) [g, m, a] = [+t.slice(0, 2), +t.slice(2, 4), t.slice(4)]; else if (/^\d{6}$/.test(t)) [g, m, a] = [+t.slice(0, 2), +t.slice(2, 4), t.slice(4)]; else return null;
    a = a.length === 2 ? (+a > (new Date().getFullYear() % 100) + 20 ? 1900 : 2000) + +a : +a;
    const d = new Date(a, m - 1, g); return d.getMonth() === m - 1 && d.getDate() === g ? iso(d) : null;
  }
  let pop, cur = null, mese = null, foc = null, modo = 'giorni';
  function crea() {
    if (pop) return;
    pop = document.createElement('div'); pop.id = 'dpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Scegli una data');
    document.body.appendChild(pop);
    pop.addEventListener('mousedown', e => e.preventDefault());
    pop.addEventListener('click', clic);
    document.addEventListener('mousedown', e => { if (cur && !pop.contains(e.target) && !cur.w.contains(e.target)) chiudi(); }, true);
    addEventListener('resize', posiziona); addEventListener('scroll', posiziona, true);
  }
  function limiti() { return { min: daIso(cur.el.min), max: daIso(cur.el.max) }; }
  function disegna(dir) {
    const sel = daIso(P.get.call(cur.el)), oggi = iso(new Date()), { min, max } = limiti();
    pop.classList.toggle('anni', modo !== 'giorni');
    let corpo;
    if (modo === 'giorni') {
      const y = mese.getFullYear(), m = mese.getMonth(), primo = new Date(y, m, 1), off = (primo.getDay() + 6) % 7, start = new Date(y, m, 1 - off);
      let h = GG.map(g => `<div class="dpw7">${g}</div>`).join('');
      for (let i = 0; i < 42; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = iso(d), wd = (d.getDay() + 6) % 7;
        const no = (min && d < min) || (max && d > max);
        const c = ['dpd', d.getMonth() !== m ? 'fu' : '', wd > 4 ? 'we' : '', k === oggi ? 'og' : '', sel && k === iso(sel) ? 'se' : '', foc && k === iso(foc) ? 'fo' : ''].filter(Boolean).join(' ');
        h += `<button type="button" class="${c}" data-d="${k}"${no ? ' disabled' : ''} aria-label="${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}"${sel && k === iso(sel) ? ' aria-pressed="true"' : ''}>${d.getDate()}</button>`;
      }
      corpo = `<div class="dpg${dir > 0 ? ' va' : dir < 0 ? ' vi' : ''}">${h}</div>`;
    } else {
      const y = mese.getFullYear();
      corpo = `<div class="dpm${dir > 0 ? ' dpg va' : dir < 0 ? ' dpg vi' : ''}" style="display:grid">${MESI.map((n, i) => `<button type="button" data-m="${i}" class="${sel && sel.getFullYear() === y && sel.getMonth() === i ? 'se' : ''}">${n.slice(0, 3)}</button>`).join('')}</div>`;
    }
    const tit = modo === 'giorni' ? MESI[mese.getMonth()] + ' ' + mese.getFullYear() : String(mese.getFullYear());
    pop.innerHTML = `<div class="dph"><button type="button" class="dpt" data-a="modo" aria-label="Scegli mese e anno">${tit} ${IC.giu}</button>
      <button type="button" class="dpn" data-a="prec" aria-label="${modo === 'giorni' ? 'Mese precedente' : 'Anno precedente'}">${IC.sx}</button><button type="button" class="dpn" data-a="succ" aria-label="${modo === 'giorni' ? 'Mese successivo' : 'Anno successivo'}">${IC.dx}</button></div>
      <div class="dpb">${corpo}</div>
      <div class="dpf"><button type="button" data-a="pulisci">Cancella</button><button type="button" class="dpo" data-a="oggi">Oggi</button></div>`;
  }
  function sposta(n) { if (modo === 'giorni') mese = new Date(mese.getFullYear(), mese.getMonth() + n, 1); else mese = new Date(mese.getFullYear() + n, mese.getMonth(), 1); disegna(n); }
  function scegli(k) { const o = cur; chiudi(); imposta(o, k, true); }
  function clic(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.d) return scegli(b.dataset.d);
    if (b.dataset.m) { mese = new Date(mese.getFullYear(), +b.dataset.m, 1); modo = 'giorni'; return disegna(0); }
    const a = b.dataset.a;
    if (a === 'prec') sposta(-1); else if (a === 'succ') sposta(1);
    else if (a === 'modo') { modo = modo === 'giorni' ? 'mesi' : 'giorni'; disegna(0); }
    else if (a === 'oggi') scegli(iso(new Date()));
    else if (a === 'pulisci') scegli('');
  }
  function posiziona() {
    if (!cur) return; const r = cur.w.getBoundingClientRect(), h = pop.offsetHeight, w = pop.offsetWidth, vh = innerHeight, vw = innerWidth;
    const sotto = r.bottom + 8 + h <= vh - 8 || r.top < h + 16; pop.classList.toggle('su', !sotto);
    pop.style.top = (sotto ? r.bottom + 8 : r.top - 8 - h) + 'px';
    pop.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
  }
  function apri(o) {
    crea(); if (cur === o) return; cur = o; o.w.classList.add('on');
    const v = daIso(P.get.call(o.el)); mese = v || new Date(); mese = new Date(mese.getFullYear(), mese.getMonth(), 1); foc = null; modo = 'giorni';
    disegna(0); posiziona(); requestAnimationFrame(() => pop.classList.add('on'));
  }
  function chiudi() { if (!cur) return; cur.w.classList.remove('on'); cur = null; pop.classList.remove('on'); }
  function imposta(o, k, lascia) {
    const prima = P.get.call(o.el); P.set.call(o.el, k || ''); o.v.value = vedi(k);
    // il campo visibile perde il fuoco prima di avvisare la pagina, così la pagina può ridisegnarsi subito (es. i filtri)
    if (lascia && document.activeElement === o.v) o.v.blur();
    if (prima !== (k || '')) { o.el.dispatchEvent(new Event('input', { bubbles: true })); o.el.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function tasti(o, e) {
    if (e.key === 'Escape' && cur) { e.preventDefault(); e.stopPropagation(); return chiudi(); }
    if (e.key === 'Enter') { const k = leggi(o.v.value); if (cur && foc) { e.preventDefault(); return scegli(iso(foc)); } if (k !== null) { e.preventDefault(); chiudi(); imposta(o, k, true); } return; }
    if (e.key === 'ArrowDown' && !cur) { e.preventDefault(); return apri(o); }
    if (!cur || modo !== 'giorni') return;
    const passi = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (passi[e.key] || e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault(); foc = foc || daIso(P.get.call(o.el)) || new Date();
      if (passi[e.key]) foc = new Date(foc.getFullYear(), foc.getMonth(), foc.getDate() + passi[e.key]); else foc = new Date(foc.getFullYear(), foc.getMonth() + (e.key === 'PageUp' ? -1 : 1), foc.getDate());
      const n = foc.getFullYear() * 12 + foc.getMonth() - (mese.getFullYear() * 12 + mese.getMonth()); if (n) mese = new Date(foc.getFullYear(), foc.getMonth(), 1); disegna(Math.sign(n));
    }
  }
  function migliora(el) {
    if (el.dataset.dp) return; el.dataset.dp = '1';
    const w = document.createElement('span'); w.className = 'dpw';
    const v = document.createElement('input'); v.type = 'text'; v.className = 'dpv ' + (el.className || ''); v.placeholder = 'gg/mm/aaaa'; v.inputMode = 'numeric'; v.autocomplete = 'off'; v.spellcheck = false;
    if (el.getAttribute('style')) v.setAttribute('style', el.getAttribute('style'));
    v.setAttribute('aria-label', (el.labels && el.labels[0] && el.labels[0].textContent.trim()) || 'Data');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dpi'; b.tabIndex = -1; b.setAttribute('aria-label', 'Apri il calendario'); b.innerHTML = IC.cal;
    el.parentNode.insertBefore(w, el); w.append(el, v, b); el.hidden = true; el.tabIndex = -1;
    const o = { el, v, w };
    v.value = vedi(P.get.call(el)); v.disabled = el.disabled; v.readOnly = el.readOnly;
    Object.defineProperty(el, 'value', { configurable: true, get() { return P.get.call(el); }, set(x) { P.set.call(el, x); v.value = vedi(x); if (cur === o) disegna(0); } });
    new MutationObserver(() => { v.disabled = el.disabled; v.readOnly = el.readOnly; }).observe(el, { attributes: true, attributeFilter: ['disabled', 'readonly'] });
    if (el.labels) for (const l of el.labels) l.addEventListener('click', e => { if (e.target === l || !w.contains(e.target)) { e.preventDefault(); v.focus(); } });
    v.addEventListener('focus', () => { if (!v.readOnly && !v.disabled) { apri(o); setTimeout(() => { try { v.select(); } catch (_) {} }, 0); } });
    v.addEventListener('click', () => { if (!v.readOnly && !v.disabled) apri(o); });
    v.addEventListener('keydown', e => tasti(o, e));
    v.addEventListener('input', e => { e.stopPropagation(); v.value = v.value.replace(/[^\d\/.\-\s]/g, ''); const k = leggi(v.value); if (k && cur === o) { foc = daIso(k); mese = new Date(foc.getFullYear(), foc.getMonth(), 1); disegna(0); } });
    v.addEventListener('change', e => e.stopPropagation());
    v.addEventListener('blur', () => { const k = leggi(v.value); if (k === null) v.value = vedi(P.get.call(el)); else imposta(o, k); setTimeout(() => { if (cur === o && document.activeElement !== v) chiudi(); }, 120); });
    b.addEventListener('click', () => { if (cur === o) chiudi(); else { v.focus(); apri(o); } });
  }
  function cerca(root) { (root.querySelectorAll ? root : document).querySelectorAll('input[type="date"]:not([data-dp])').forEach(migliora); }
  function avvia() { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); cerca(document); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches('input[type="date"]')) migliora(n); else cerca(n); } }).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
  window.DATEPICK = { leggi, vedi };
})();

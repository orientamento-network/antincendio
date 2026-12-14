// Menu del telefono: le sezioni diventano una barra di icone in basso, che si rimpicciolisce
// quando si scorre la pagina verso il basso e torna grande quando si risale.
// Con più di 5 sezioni le ultime finiscono in «Altro». Sul computer il menu resta quello in alto.
(function () {
  const P = {
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    clienti: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6',
    agenda: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16 2v4M8 2v4M4 10h16',
    visite: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16 2v4M8 2v4M4 10h16M9 15.5l2 2 4-4',
    magazzino: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
    rapportini: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
    richieste: 'M4 13h4l2 3h4l2-3h4M4 13l2.5-8h11L20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
    analisi: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
    impostazioni: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
    presidi: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    altro: 'M5 12h.01M12 12h.01M19 12h.01'
  };
  const ICO = { cruscotto: 'home', riepilogo: 'home', clienti: 'clienti', agenda: 'agenda', oggi: 'visite', magazzino: 'magazzino', interventi: 'rapportini', richieste: 'richieste', analisi: 'analisi', impostazioni: 'impostazioni', presidi: 'presidi' };
  const CORTO = { cruscotto: 'Home', oggi: 'Visite', riepilogo: 'Riepilogo', impostazioni: 'Impostaz.' };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"${k === 'altro' ? ' style="stroke-width:3.2"' : ''}><path d="${P[k] || P.home}"/></svg>`;
  const MAX = 5;

  const st = document.createElement('style');
  st.textContent = `
#nav .nic,#nav .nlb,#nav .nmore{display:none}
@media(max-width:760px){
 html{overflow-x:clip}
 body{padding-bottom:calc(96px + env(safe-area-inset-bottom))}
 #toast{bottom:calc(98px + env(safe-area-inset-bottom))!important}
 #nav{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:15;width:auto;order:0;margin:0;justify-content:space-around;gap:2px;padding:6px;border-radius:26px;overflow:visible;
  box-shadow:0 10px 30px rgba(0,0,0,.16),0 0 0 1px var(--line);transition:left .35s cubic-bezier(.22,1,.36,1),right .35s cubic-bezier(.22,1,.36,1),padding .35s cubic-bezier(.22,1,.36,1),border-radius .35s}
 #nav>.ind{display:none!important}
 #nav>a,#nav>.nmore{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 2px 4px;border-radius:18px;border:0;background:none;font:inherit;font-size:11px;line-height:1.15;color:var(--mut);cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent;transition:gap .3s,padding .3s}
 #nav>a.on,#nav>.nmore.on{color:var(--red)}
 #nav>a .tx{display:none}
 #nav .nic{display:grid;place-items:center;width:46px;height:28px;border-radius:14px;transition:background .25s,width .35s,height .35s}
 #nav>a.on .nic,#nav>.nmore.on .nic{background:rgba(196,36,36,.13)}
 #nav .nic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
 #nav .nlb{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-height:14px;transition:opacity .2s,max-height .35s}
 #nav.mini{left:max(10px,calc(50% - 130px));right:max(10px,calc(50% - 130px));padding:4px;border-radius:22px}
 #nav.mini .nlb{opacity:0;max-height:0}
 #nav.mini>a,#nav.mini>.nmore{gap:0;padding:3px 0}
 #nav.mini .nic{width:40px;height:32px;border-radius:16px}
 #nav>a.xtra{display:none}
 #nav .nmore{display:flex}
 #nav .nb{position:absolute;top:0;left:calc(50% + 8px);margin:0;min-width:18px;height:18px;padding:0 5px;font-size:11px}
 #nav .nmore .dot{position:absolute;top:3px;left:calc(50% + 12px);width:9px;height:9px;border-radius:50%;background:var(--red);box-shadow:0 0 0 2px var(--card)}
 #navMore{position:fixed;right:10px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:16;min-width:220px;background:var(--card);border-radius:22px;padding:8px;box-shadow:0 14px 40px rgba(0,0,0,.2),0 0 0 1px var(--line);transform-origin:100% 100%;animation:nmIn .22s cubic-bezier(.22,1,.36,1)}
 #navMore[hidden]{display:none}
 #navMore a{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:14px;color:var(--ink);text-decoration:none;font-size:15px}
 #navMore a.on{color:var(--red);background:rgba(196,36,36,.08)}
 #navMore a:hover{background:var(--bg)}
 #navMore svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
 #navMore .nb{margin-left:auto}
 @keyframes nmIn{from{opacity:0;transform:scale(.92) translateY(6px)}}
}
@media(prefers-reduced-motion:reduce){#nav,#nav *,#navMore{transition:none!important;animation:none!important}}`;
  document.head.appendChild(st);

  let nav, more, sheet;
  const xtra = () => [...nav.querySelectorAll(':scope>a.xtra')];
  function decora() {
    nav = document.getElementById('nav'); if (!nav) return;
    const links = [...nav.querySelectorAll(':scope>a')];
    for (const a of links) {
      if (a.querySelector('.nic')) continue;
      const k = a.dataset.k || (a.getAttribute('href') || '').slice(1);
      // il testo resta per il computer (dentro .tx), sul telefono c'è icona + etichetta corta
      const nodi = [...a.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
      const lab = nodi.map(n => n.textContent).join('').trim();
      nodi.forEach(n => { const s = document.createElement('span'); s.className = 'tx'; s.textContent = n.textContent; n.replaceWith(s) });
      a.insertAdjacentHTML('afterbegin', `<span class="nic">${svg(ICO[k])}</span><span class="nlb">${CORTO[k] || lab}</span>`);
      a.setAttribute('aria-label', lab);
    }
    links.forEach((a, i) => a.classList.toggle('xtra', links.length > MAX && i >= MAX - 1));
    more = nav.querySelector(':scope>.nmore');
    if (links.length > MAX && !more) {
      more = document.createElement('button'); more.type = 'button'; more.className = 'nmore';
      more.setAttribute('aria-haspopup', 'true'); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-label', 'Altre sezioni');
      more.innerHTML = `<span class="nic">${svg('altro')}</span><span class="nlb">Altro</span>`;
      more.onclick = e => { e.stopPropagation(); sheet && !sheet.hidden ? chiudi() : apri() };
      nav.appendChild(more);
    } else if (links.length <= MAX && more) { more.remove(); more = null }
    stato();
  }
  function stato() {
    if (!more) return;
    const xs = xtra();
    more.classList.toggle('on', xs.some(a => a.classList.contains('on')));
    const badge = xs.some(a => { const b = a.querySelector('.nb'); return b && !b.hidden && b.textContent.trim() });
    let d = more.querySelector('.dot'); if (badge && !d) { d = document.createElement('span'); d.className = 'dot'; more.appendChild(d) } else if (!badge && d) d.remove();
  }
  function apri() {
    if (!sheet) { sheet = document.createElement('div'); sheet.id = 'navMore'; sheet.setAttribute('role', 'menu'); document.body.appendChild(sheet) }
    sheet.innerHTML = xtra().map(a => { const b = a.querySelector('.nb'); return `<a role="menuitem" href="${a.getAttribute('href')}" class="${a.classList.contains('on') ? 'on' : ''}">${a.querySelector('.nic').innerHTML}<span>${a.getAttribute('aria-label')}</span>${b && !b.hidden && b.textContent.trim() ? `<span class="nb">${b.textContent}</span>` : ''}</a>` }).join('');
    sheet.hidden = false; more.setAttribute('aria-expanded', 'true');
    sheet.querySelectorAll('a').forEach(x => x.onclick = () => chiudi());
    const f = sheet.querySelector('a'); if (f) f.focus({ preventScroll: true });
  }
  function chiudi() { if (sheet) sheet.hidden = true; if (more) more.setAttribute('aria-expanded', 'false') }
  document.addEventListener('click', e => { if (sheet && !sheet.hidden && !sheet.contains(e.target)) chiudi() });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && !sheet.hidden) { chiudi(); more && more.focus() } });
  addEventListener('hashchange', () => { chiudi(); nav && nav.classList.remove('mini') });

  // si rimpicciolisce scorrendo in giù, torna grande risalendo o in cima alla pagina
  let ultY = scrollY, rq = 0;
  addEventListener('scroll', () => {
    if (rq) return; rq = requestAnimationFrame(() => {
      rq = 0; if (!nav) return; const y = scrollY, d = y - ultY;
      if (y < 40) nav.classList.remove('mini');
      else if (d > 8) { nav.classList.add('mini'); chiudi() }
      else if (d < -8) nav.classList.remove('mini');
      if (Math.abs(d) > 8 || y < 40) ultY = y;
    });
  }, { passive: true });

  function avvia() {
    decora();
    const n = document.getElementById('nav'); if (!n) return;
    let t = 0; new MutationObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(decora) }).observe(n, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'], characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
})();

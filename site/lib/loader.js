/* Sicurtech Antincendio · schermata di caricamento animata (O Orientamento che si disegna, omino Sicurtech, barra di avanzamento)
   LOADER.show(testo, {subito})  LOADER.set(testo)  LOADER.done(testo) -> Promise  LOADER.hide() */
(function () {
  const CSS = `
#ldr{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:var(--bg,#f2f1ef);color:var(--ink,#1b1b1d);font-family:Jost,system-ui,sans-serif;opacity:0;transition:opacity .45s cubic-bezier(.22,1,.36,1);pointer-events:none}
#ldr.on{opacity:1;pointer-events:auto}
#ldr::before{content:"";position:absolute;inset:0;background:radial-gradient(560px 400px at 50% 30%,rgba(196,36,36,.12),transparent 70%);pointer-events:none}
#ldr .lw{position:relative;display:flex;flex-direction:column;align-items:center;gap:22px;transform:translateY(8px) scale(.97);transition:transform .6s cubic-bezier(.22,1,.36,1)}
#ldr.on .lw{transform:none}
#ldr.out .lw{transform:translateY(-6px) scale(1.03)}
#ldr .lr{position:relative;width:184px;height:236px}
#ldr .lr svg{width:100%;height:100%;overflow:visible}
#ldr .o{fill:none;stroke:#d0262b;stroke-width:25;stroke-dasharray:590;stroke-dashoffset:590}
#ldr .sw{fill:none;stroke:#fff;stroke-opacity:.7;stroke-width:8;stroke-linecap:round;stroke-dasharray:50 540;opacity:0}
#ldr.a .o{animation:ldr-draw 1s cubic-bezier(.22,1,.36,1) forwards}
#ldr.a .sw{opacity:1;animation:ldr-run 1.4s linear infinite 1s}
#ldr.ok .sw{animation:none;opacity:0;transition:opacity .3s}
#ldr.ok .o{stroke-dashoffset:0;animation:ldr-pulse .5s ease-out}
#ldr .om{transform:scale(0);opacity:0}
#ldr.a .om{animation:ldr-pop .6s cubic-bezier(.34,1.56,.64,1) .45s forwards}
#ldr .om path{stroke:var(--bg,#f2f1ef);stroke-width:3;paint-order:stroke}
#ldr .casco{animation:ldr-casco 1.2s ease-in-out infinite}
#ldr .lt{font-size:15px;letter-spacing:.02em;color:var(--mut,#646468);min-height:1.5em;text-align:center;transition:opacity .25s}
#ldr .lt b{color:var(--ink,#1b1b1d);font-weight:500}
#ldr .lb{width:200px;height:4px;border-radius:4px;background:rgba(128,128,128,.18);overflow:hidden}
#ldr .lb i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#c42424,#e05a5a);transition:width .6s cubic-bezier(.22,1,.36,1)}
@keyframes ldr-draw{to{stroke-dashoffset:0}}
@keyframes ldr-run{to{stroke-dashoffset:-590}}
@keyframes ldr-pop{to{transform:scale(1);opacity:1}}
@keyframes ldr-casco{50%{transform:translateY(-2px)}}
@keyframes ldr-pulse{50%{stroke-width:31}}
@media (prefers-reduced-motion:reduce){#ldr *{animation:none!important;transition:none!important}#ldr .o{stroke-dashoffset:0}#ldr .om{transform:none;opacity:1}}`;
  const LOGO = `<svg viewBox="-100 -128 200 256" aria-hidden="true"><g transform="rotate(11)"><path class="o" d="M0 -111 A61 61 0 0 1 61 -50 L61 50 A61 61 0 0 1 -61 50 L-61 -50 A61 61 0 0 1 0 -111 Z"/><path class="sw" d="M0 -111 A61 61 0 0 1 61 -50 L61 50 A61 61 0 0 1 -61 50 L-61 -50 A61 61 0 0 1 0 -111 Z"/></g><g class="om"><g transform="translate(-54.4,-60.6) scale(1.25)"><path fill="#c42424" d="M5 20 H82 V26 L77 28.5 L66 31.5 L56 33 L51 35.5 V95 H41 V60 L38.5 58 L36 60.5 L21 95 H13 L32.5 36 L31 33 L20 31.5 L10 28.5 L5 26 Z"/><path fill="#c42424" d="M37.5 11.5 H52.5 C52.5 16 49.5 19 47.5 19.5 V21 H43 V19.5 C40.5 19 37.5 16 37.5 11.5 Z"/><g class="casco"><path fill="#f2c200" d="M36 11 C36 5.2 40 2 45 2 C50 2 54 5.2 54 11 Z"/></g></g></g></svg>`;
  let el, bar, txt, pct = 0, tick = null;
  function crea() {
    if (el) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'ldr'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="lw"><div class="lr">${LOGO}</div><div class="lt"></div><div class="lb"><i></i></div></div>`;
    (document.body || document.documentElement).appendChild(el);
    bar = el.querySelector('.lb i'); txt = el.querySelector('.lt');
  }
  function avanza(v) { pct = Math.max(pct, Math.min(100, v)); bar.style.width = pct + '%'; }
  function scorri() { clearInterval(tick); tick = setInterval(() => avanza(pct + (90 - pct) * 0.08), 220); }
  window.LOADER = {
    show(t, o = {}) {
      crea(); el.classList.remove('ok', 'out', 'a'); void el.offsetWidth; el.classList.add('a'); txt.innerHTML = t || 'Caricamento…';
      if (o.subito) { el.style.transition = 'none'; el.classList.add('on'); void el.offsetWidth; el.style.transition = ''; }
      else requestAnimationFrame(() => el.classList.add('on'));
      pct = 0; bar.style.width = '0'; avanza(o.da || 12); scorri();
    },
    set(t, p) { crea(); if (t != null) txt.innerHTML = t; if (p != null) avanza(p); },
    done(t) {
      return new Promise(res => {
        if (!el || !el.classList.contains('on')) return res();
        clearInterval(tick); if (t) txt.innerHTML = t; avanza(100); el.classList.add('ok');
        setTimeout(res, 650);
      });
    },
    hide() {
      if (!el) return Promise.resolve();
      return this.done().then(() => new Promise(res => { el.classList.add('out'); el.classList.remove('on'); setTimeout(() => { el.classList.remove('ok', 'out', 'a'); res(); }, 460); }));
    },
  };
})();

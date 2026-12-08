/* Sicurtech Antincendio · schermata di caricamento animata (omino, anello che gira, barra di avanzamento)
   LOADER.show(testo, {subito})  LOADER.set(testo)  LOADER.done(testo) -> Promise  LOADER.hide() */
(function () {
  const CSS = `
#ldr{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:var(--bg,#f2f1ef);color:var(--ink,#1b1b1d);font-family:Jost,system-ui,sans-serif;opacity:0;transition:opacity .45s cubic-bezier(.22,1,.36,1);pointer-events:none}
#ldr.on{opacity:1;pointer-events:auto}
#ldr::before{content:"";position:absolute;inset:0;background:radial-gradient(560px 400px at 50% 30%,rgba(196,36,36,.12),transparent 70%);pointer-events:none}
#ldr .lw{position:relative;display:flex;flex-direction:column;align-items:center;gap:22px;transform:translateY(8px) scale(.97);transition:transform .6s cubic-bezier(.22,1,.36,1)}
#ldr.on .lw{transform:none}
#ldr.out .lw{transform:translateY(-6px) scale(1.03)}
#ldr .lr{position:relative;width:132px;height:132px}
#ldr .lr svg.ring{position:absolute;inset:0;width:100%;height:100%;animation:ldr-rot 1.4s linear infinite}
#ldr .lr .trk{stroke:rgba(128,128,128,.18)}
#ldr .lr .arc{stroke:#c42424;stroke-linecap:round;stroke-dasharray:60 240;animation:ldr-dash 1.4s cubic-bezier(.45,0,.25,1) infinite}
#ldr.ok .lr .arc{stroke-dasharray:283 0;animation:none;transition:stroke-dasharray .5s cubic-bezier(.22,1,.36,1)}
#ldr.ok .lr svg.ring{animation-play-state:paused}
#ldr .om{position:absolute;left:50%;top:50%;width:74px;height:74px;transform:translate(-50%,-50%);animation:ldr-pop .7s cubic-bezier(.34,1.56,.64,1) both}
#ldr .om .casco{transform-origin:45px 11px;animation:ldr-casco 1.4s ease-in-out infinite}
#ldr.ok .om{animation:ldr-ok .5s cubic-bezier(.34,1.56,.64,1)}
#ldr .lt{font-size:15px;letter-spacing:.02em;color:var(--mut,#646468);min-height:1.5em;text-align:center;transition:opacity .25s}
#ldr .lt b{color:var(--ink,#1b1b1d);font-weight:500}
#ldr .lb{width:200px;height:4px;border-radius:4px;background:rgba(128,128,128,.18);overflow:hidden}
#ldr .lb i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#c42424,#e05a5a);transition:width .6s cubic-bezier(.22,1,.36,1)}
@keyframes ldr-rot{to{transform:rotate(360deg)}}
@keyframes ldr-dash{0%{stroke-dasharray:20 263;stroke-dashoffset:0}50%{stroke-dasharray:150 133;stroke-dashoffset:-40}100%{stroke-dasharray:20 263;stroke-dashoffset:-283}}
@keyframes ldr-pop{from{opacity:0;transform:translate(-50%,-40%) scale(.6)}}
@keyframes ldr-casco{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.6px)}}
@keyframes ldr-ok{50%{transform:translate(-50%,-50%) scale(1.12)}}
@media (prefers-reduced-motion:reduce){#ldr *{animation:none!important;transition:none!important}}`;
  const OMINO = `<svg class="om" viewBox="0 0 88 98" aria-hidden="true"><path fill="#c42424" d="M5 20 H82 V26 L77 28.5 L66 31.5 L56 33 L51 35.5 V95 H41 V60 L38.5 58 L36 60.5 L21 95 H13 L32.5 36 L31 33 L20 31.5 L10 28.5 L5 26 Z"/><path fill="#c42424" d="M37.5 11.5 H52.5 C52.5 16 49.5 19 47.5 19.5 V21 H43 V19.5 C40.5 19 37.5 16 37.5 11.5 Z"/><g class="casco"><path fill="#f2c200" d="M36 11 C36 5.2 40 2 45 2 C50 2 54 5.2 54 11 Z"/><rect x="34.5" y="9.8" width="21" height="2.6" rx="1.3" fill="#f2c200"/></g></svg>`;
  let el, bar, txt, pct = 0, tick = null;
  function crea() {
    if (el) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'ldr'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="lw"><div class="lr"><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="45" fill="none" stroke-width="4"/><circle class="arc" cx="50" cy="50" r="45" fill="none" stroke-width="4"/></svg>${OMINO}</div><div class="lt"></div><div class="lb"><i></i></div></div>`;
    (document.body || document.documentElement).appendChild(el);
    bar = el.querySelector('.lb i'); txt = el.querySelector('.lt');
  }
  function avanza(v) { pct = Math.max(pct, Math.min(100, v)); bar.style.width = pct + '%'; }
  function scorri() { clearInterval(tick); tick = setInterval(() => avanza(pct + (90 - pct) * 0.08), 220); }
  window.LOADER = {
    show(t, o = {}) {
      crea(); el.classList.remove('ok', 'out'); txt.innerHTML = t || 'Caricamento…';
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
      return this.done().then(() => new Promise(res => { el.classList.add('out'); el.classList.remove('on'); setTimeout(() => { el.classList.remove('ok', 'out'); res(); }, 460); }));
    },
  };
})();

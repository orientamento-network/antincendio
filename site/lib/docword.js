/* Sicurtech · documenti Word dello studio → PDF identico
   I modelli Word (con i segnaposto {{…}}) stanno nell'archivio privato "registri/_modelli/<nome>.docx".
   La piattaforma li compila qui con i dati, la funzione Supabase "converti" li trasforma in PDF (CloudConvert)
   e il PDF si archivia per lo staff e per il cliente. Se manca qualcosa si usa la versione impaginata nel browser. */
(function () {
  const RG = 'registri';
  const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const js = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('libreria non caricata')); document.head.appendChild(s) });
  let lib = null;
  const libs = () => lib || (lib = Promise.all([js('/lib/pizzip.min.js?v=1'), js('/lib/docxtemplater.min.js?v=1')]).catch(e => { lib = null; throw e }));
  const modelli = {};
  async function modello(nome) {
    if (modelli[nome]) return modelli[nome];
    const { data, error } = await SB.storage.from(RG).download('_modelli/' + nome + '.docx');
    if (error || !data) return null;
    return (modelli[nome] = await data.arrayBuffer());
  }
  function dimentica(nome) { delete modelli[nome] }
  function compila(buf, dati) {
    const d = new window.docxtemplater(new PizZip(buf), { paragraphLoop: true, linebreaks: true, delimiters: { start: '{{', end: '}}' }, nullGetter: () => '' });
    d.render(dati);
    return d.getZip().generate({ type: 'uint8array', compression: 'DEFLATE' });
  }
  const u8b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s) };
  const b64u8 = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  async function converti(u8, nome) {
    const { data: s } = await SB.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/converti', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s.session && s.session.access_token) }, body: JSON.stringify({ docx: u8b64(u8), nome }) });
    let j = {}; try { j = await r.json() } catch (_) { }
    if (!r.ok || j.error) throw new Error(j.error || (r.status === 404 ? 'la funzione “converti” non è installata in Supabase' : 'conversione non riuscita'));
    return { pdf: b64u8(j.pdf), pagine: j.pagine, totale: j.totale };
  }
  async function salva(percorso, u8, tipo) {
    const { error } = await SB.storage.from(RG).upload(percorso, new Blob([u8], { type: tipo }), { upsert: true, contentType: tipo });
    if (error) throw new Error('archiviazione non riuscita (' + error.message + ')');
  }
  // compila + converte + archivia; restituisce false se il modello Word non è stato caricato
  async function genera(nome, dati, percorso) {
    await libs();
    const buf = await modello(nome);
    if (!buf) return false;
    let docx = compila(buf, dati), r = await converti(docx, nome);
    if (nome === 'registro' && r.pagine && String(r.pagine) !== String(dati.pagine)) { dati = Object.assign({}, dati, { pagine: r.pagine }); docx = compila(buf, dati); r = await converti(docx, nome) }
    await salva(percorso, r.pdf, 'application/pdf');
    return { pagine: r.pagine };
  }
  // mostra un PDF archiviato nella finestra già aperta al clic; false se non c'è
  async function mostra(w, percorso, nomeFile) {
    const { data, error } = await SB.storage.from(RG).download(percorso);
    if (error || !data || !w || w.closed) return false;
    const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
    const d = w.document;
    d.open();
    d.write(`<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>${(nomeFile || 'Documento').replace(/[<&]/g, '')}</title><style>html,body{margin:0;height:100%;background:#525659}body{display:flex;flex-direction:column}.bar{display:flex;gap:10px;align-items:center;justify-content:center;padding:10px;background:#1f2a44;color:#fff;font:14px system-ui,sans-serif}.bar a,.bar button{font:600 14px system-ui,sans-serif;padding:9px 16px;border-radius:8px;border:0;background:#c42424;color:#fff;cursor:pointer;text-decoration:none}.bar button{background:#fff;color:#1f2a44}iframe{flex:1;border:0;width:100%}</style></head><body><div class="bar"><a id="sc" download>Scarica PDF</a><button onclick="window.close()">Chiudi</button></div><iframe title="Documento"></iframe></body></html>`);
    d.close();
    const a = d.getElementById('sc'); a.href = url; a.download = (nomeFile || 'documento') + '.pdf';
    d.querySelector('iframe').src = url;
    return true;
  }
  window.DOCWORD = { RG, DOCX, libs, modello, dimentica, compila, converti, genera, mostra };
})();

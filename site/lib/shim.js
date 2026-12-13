/* Sicurtech Antincendio · ponte tra il gestionale e Supabase.
   Il gestionale è nato come prototipo con un archivio a "documenti"; qui lo stesso
   linguaggio (collection/doc/onSnapshot/set/delete) viene tradotto in tabelle Supabase.
   Le pagine che lo usano devono caricare prima lib/supabase.js e lib/sb.js. */
(function () {
  const TAB = { clienti: 1, presidi: 1, interventi: 1, agenda: 1, articoli: 1, catalogo: 1, movimenti: 1, fornitori: 1, marche: 1, impostazioni: 1 };
  const CONCLI = { presidi: 1, interventi: 1, agenda: 1, movimenti: 1 };
  // Campi che il cliente non deve mai vedere: finiscono nella tabella "riservati"
  const RIS = { interventi: ['importo'], clienti: ['econ', 'note'] };
  const err = (e) => ({ code: /permission|policy|denied|violates/i.test(String(e && (e.message || e.code))) ? 'invalid_argument' : 'unavailable', message: String(e && e.message || e) });

  let ME = null; // profilo dell'utente collegato
  // nominativo sempre nella forma Cognome Nome
  // vecchi account con tutto in "nome" (scritto come Nome Cognome): la prima parola è il nome
  const nomeP = p => { if (!p) return ''; let c = (p.cognome || '').trim(), n = (p.nome || '').trim(); if (!c && n.includes(' ')) { const w = n.split(/\s+/); n = w[0]; c = w.slice(1).join(' ') } return [c, n].filter(Boolean).join(' ') || p.email || '' };
  const cache = {}, subs = {}, ris = {};
  const freeze = (o) => o;
  const snapDoc = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } });
  const snapCol = (col) => { const docs = Object.entries(cache[col] || {}).map(([id, d]) => snapDoc(id, d)); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [] }; };
  const emit = (col) => (subs[col] || []).forEach(f => { try { f() } catch (e) { console.error(e) } });

  async function tutte(q) { // legge tutte le righe a pagine da 1000
    let out = [], da = 0;
    for (;;) { const { data, error } = await q().range(da, da + 999); if (error) throw error; out = out.concat(data || []); if (!data || data.length < 1000) break; da += 1000; }
    return out;
  }
  async function caricaRis(tab) {
    if (!RIS[tab]) return;
    const r = await tutte(() => SB.from('riservati').select('id,data').eq('tabella', tab));
    ris[tab] = {}; r.forEach(x => ris[tab][x.id] = x.data || {});
  }
  async function carica(col) {
    if (col === 'utenti') {
      const r = await tutte(() => SB.from('profili').select('*').in('ruolo', ['admin', 'tecnico']));
      cache[col] = {}; r.forEach(p => { cache[col][p.id] = { dal: String(p.creato || '').slice(0, 10) }; NOMI[p.id] = nomeP(p); });
      return;
    }
    if (col === '_profili') {
      const r = await tutte(() => SB.from('profili').select('*'));
      cache[col] = {}; r.forEach(p => { cache[col][p.id] = p; NOMI[p.id] = nomeP(p); });
      return;
    }
    if (col === 'ruoli') { cache[col] = {}; return; }
    if (col === 'richieste') {
      const r = await tutte(() => SB.from('richieste').select('*').order('creata', { ascending: false }));
      cache[col] = {}; r.forEach(x => cache[col][x.id] = { clienteId: x.cliente_id, utente: x.utente, tipo: x.tipo, presidioId: x.presidio_id || '', testo: x.testo, urgente: x.urgente, stato: x.stato, risposta: x.risposta || '', creata: x.creata, aggiornata: x.aggiornata });
      return;
    }
    if (!TAB[col]) { cache[col] = {}; return; }
    let r;
    try { r = await tutte(() => SB.from(col).select('id,data')); }
    catch (e) {
      // tabella non ancora creata (es. catalogo prima dello script 05): vuota, senza bloccare il resto
      if (col === 'catalogo' && /catalogo|PGRST205|42P01|does not exist|schema cache/i.test((e.code || '') + ' ' + (e.message || ''))) { cache[col] = {}; return; }
      throw e;
    }
    await caricaRis(col);
    cache[col] = {}; r.forEach(x => cache[col][x.id] = freeze(Object.assign({}, x.data || {}, (ris[col] || {})[x.id] || {})));
  }

  // Aggiornamenti in tempo reale: un solo canale, ricarica la tabella toccata
  const timers = {};
  function ricarica(col) { clearTimeout(timers[col]); timers[col] = setTimeout(() => carica(col).then(() => emit(col)).catch(() => {}), 350); }
  let canale = null;
  function canaleLive() {
    if (canale) return;
    canale = SB.channel('gestionale');
    const map = { profili: ['utenti', '_profili'], riservati: ['interventi', 'clienti'] };
    ['clienti', 'presidi', 'interventi', 'agenda', 'articoli', 'catalogo', 'movimenti', 'fornitori', 'marche', 'impostazioni', 'riservati', 'richieste', 'profili'].forEach(t => {
      canale.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => (map[t] || [t]).forEach(c => { if (subs[c] && subs[c].length) ricarica(c) }));
    });
    canale.subscribe();
  }

  function split(col, data) {
    const pub = Object.assign({}, data), priv = {};
    (RIS[col] || []).forEach(k => { if (k in pub) { priv[k] = pub[k]; delete pub[k]; } });
    return { pub, priv };
  }
  async function scrivi(col, id, data) {
    if (col === 'utenti' || col === 'ruoli') return; // gestiti dal sito, non dal gestionale
    if (col === 'richieste') {
      const { error } = await SB.from('richieste').update({ stato: data.stato, risposta: data.risposta || '', aggiornata: new Date().toISOString() }).eq('id', id);
      if (error) throw err(error);
      cache[col] = cache[col] || {}; cache[col][id] = Object.assign({}, data); emit(col); return;
    }
    if (!TAB[col]) throw { code: 'invalid_argument', message: 'tabella sconosciuta ' + col };
    const { pub, priv } = split(col, data);
    const cliente_id = col === 'clienti' ? id : CONCLI[col] ? (data.clienteId || null) : null;
    const { error } = await SB.from(col).upsert({ id, cliente_id, data: pub });
    if (error && col === 'catalogo' && /catalogo|PGRST205|42P01|does not exist|schema cache/i.test((error.code || '') + ' ' + (error.message || ''))) throw { code: 'unavailable', message: 'Manca la tabella del catalogo: esegui lo script 05_catalogo.sql in Supabase' };
    if (error) throw err(error);
    if (RIS[col]) { const r = await SB.from('riservati').upsert({ tabella: col, id, data: priv }); if (r.error) throw err(r.error); }
    cache[col] = cache[col] || {}; cache[col][id] = Object.assign({}, data); emit(col);
  }
  async function cancella(col, id) {
    if (col === 'richieste') { const { error } = await SB.from('richieste').delete().eq('id', id); if (error) throw err(error); }
    else if (TAB[col]) {
      const { error } = await SB.from(col).delete().eq('id', id); if (error) throw err(error);
      if (RIS[col]) await SB.from('riservati').delete().eq('tabella', col).eq('id', id);
    }
    if (cache[col]) { delete cache[col][id]; emit(col); }
  }

  function colRef(col) {
    return {
      path: col,
      doc: (id) => docRef(col + '/' + (id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)))),
      onSnapshot(next, onErr) {
        (subs[col] = subs[col] || []).push(() => next(snapCol(col)));
        canaleLive();
        carica(col).then(() => next(snapCol(col))).catch(e => onErr && onErr(err(e)));
        return () => { subs[col] = (subs[col] || []).filter(f => f !== next) };
      },
      get: () => carica(col).then(() => snapCol(col)),
    };
  }
  function docRef(path) {
    const i = path.lastIndexOf('/'), col = path.slice(0, i), id = path.slice(i + 1);
    return {
      id, path,
      set: (d) => scrivi(col, id, d),
      update: (d) => scrivi(col, id, Object.assign({}, (cache[col] || {})[id] || {}, d)),
      delete: () => cancella(col, id),
      get: () => carica(col).then(() => snapDoc(id, (cache[col] || {})[id])),
      onSnapshot(next, onErr) {
        const f = () => next(snapDoc(id, (cache[col] || {})[id]));
        (subs[col] = subs[col] || []).push(f);
        canaleLive();
        carica(col).then(f).catch(e => onErr && onErr(err(e)));
        return () => { subs[col] = (subs[col] || []).filter(x => x !== f) };
      },
    };
  }
  const NOMI = {};
  const DB = { collection: colRef, doc: docRef };
  const USER = {
    id: async () => ME && ME.id,
    isOwner: async () => !!ME && ME.ruolo === 'admin',
    canEdit: async () => !!ME && (ME.ruolo === 'admin' || ME.ruolo === 'tecnico'),
    can: async () => true,
    me: async () => ({ id: ME && ME.id, name: ME && nomeP(ME) }),
    profiles: async (ids) => { const o = {}; (ids || []).forEach(i => o[i] = { name: NOMI[i] || '' }); return o; },
  };
  const DL = {
    save: async ({ filename, data, mimeType }) => {
      const b = data instanceof Blob ? data : new Blob([data], { type: mimeType || 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    }
  };

  // API usata dal gestionale per inviti, accessi e uscita
  async function funzione(body) {
    const { data: s } = await SB.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/invia', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s.session && s.session.access_token) }, body: JSON.stringify(body) });
    let j = {}; try { j = await r.json() } catch (_) {}
    if (!r.ok || j.error) throw new Error(j.error || 'Operazione non riuscita');
    ricarica('_profili'); ricarica('utenti');
    return j;
  }
  // avviso per mail: articoli di un magazzino sotto scorta o esauriti (funzione "avvisi")
  async function avviso(body) {
    const { data: s } = await SB.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/avvisi', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s.session && s.session.access_token) }, body: JSON.stringify(body) });
    let j = {}; try { j = await r.json() } catch (_) {}
    if (!r.ok || j.error) throw new Error(j.error || 'Mail non inviata');
    return j;
  }
  // archivio su Dropbox (funzione "dropbox")
  async function dropbox(body) {
    const { data: s } = await SB.auth.getSession();
    let r;
    try { r = await fetch(SB_URL + '/functions/v1/dropbox', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + (s.session && s.session.access_token) }, body: JSON.stringify(body) }); }
    catch (_) { throw new Error('Dropbox non raggiungibile: controlla la connessione o che la funzione «dropbox» sia pubblicata in Supabase'); }
    let j = {}; try { j = await r.json() } catch (_) {}
    if (r.status === 404) throw new Error('La funzione «dropbox» non è ancora pubblicata in Supabase');
    if (!r.ok || j.error) throw new Error(j.error || 'Operazione Dropbox non riuscita');
    return j;
  }
  window.SBX = {
    avviso, dropbox,
    get me() { return ME },
    invita: (email, ruolo, cliente_id, nome) => funzione({ azione: 'invita', email, ruolo, cliente_id, nome }),
    reinvia: (email, ruolo, cliente_id) => funzione({ azione: 'reinvia', email, ruolo, cliente_id }),
    rimuovi: (id) => funzione({ azione: 'rimuovi', id }),
    anagrafica: async (id, dati) => { const { error } = await SB.from('profili').update(dati).eq('id', id); if (error) throw new Error(/column|schema cache/i.test(error.message) ? 'Manca l’aggiornamento del database (script 03_anagrafica.sql)' : 'Dati non salvati: ' + error.message); ricarica('_profili'); },
    esci: async () => { if (window.LOADER) LOADER.show('Uscita in corso…', { da: 30 }); await SB.auth.signOut(); if (window.LOADER) await LOADER.done('A presto!'); location.href = '/'; },
    salvaNome: async (cognome, nome) => { const { error } = await SB.from('profili').update({ nome, cognome }).eq('id', ME.id); if (error) throw new Error('Nome non salvato'); ME.nome = nome; ME.cognome = cognome; NOMI[ME.id] = nomeP(ME); ricarica('utenti'); ricarica('_profili'); },
    password: async (pw) => { const { error } = await SB.auth.updateUser({ password: pw }); if (error) throw new Error(/different/i.test(error.message) ? 'La nuova password è uguale a quella attuale' : 'Password non cambiata: ' + error.message); },
  };

  // Il gestionale chiede le capacità con claude.use(nome): rispondiamo solo dopo aver verificato l'accesso
  const pronto = (async () => {
    ME = await mioProfilo();
    if (!ME || !(ME.ruolo === 'admin' || ME.ruolo === 'tecnico')) { location.replace(paginaPer(ME)); return false; }
    SB.from('profili').update({ ultimo_accesso: new Date().toISOString() }).eq('id', ME.id).then(() => {});
    NOMI[ME.id] = nomeP(ME);
    SB.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') location.href = '/'; });
    return true;
  })();
  window.claude = { use: async (n) => (await pronto) ? ({ db: DB, user: USER, downloads: DL })[n] || null : null };
})();

/* Sicurtech Antincendio · collegamento a Supabase (condiviso da tutte le pagine)
   SB_URL e SB_KEY sono pubblici: la protezione dei dati è fatta dalle regole del database. */
window.SB_URL = 'https://fniomzznbivlmqjhtyan.supabase.co';
window.SB_KEY = 'sb_publishable_iuFW2kIuO0mi7KPO8Aj1FQ_lP6KqloN';
window.SB = window.supabase.createClient(SB_URL, SB_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
});

/* Profilo dell'utente collegato: {id, email, nome, ruolo, cliente_id} oppure null */
window.mioProfilo = async function () {
  const { data: s } = await SB.auth.getSession();
  const u = s && s.session && s.session.user;
  if (!u) return null;
  const { data: p } = await SB.from('profili').select('id,email,nome,ruolo,cliente_id').eq('id', u.id).maybeSingle();
  return p || { id: u.id, email: u.email, ruolo: null };
};
window.paginaPer = p => p && (p.ruolo === 'admin' || p.ruolo === 'tecnico') ? '/gestionale.html' : p && p.ruolo === 'cliente' ? '/cliente.html' : '/';

/* Uscita automatica dopo 8 ore senza attività */
(function () {
  const K = 'sa_ultimo', LIM = 8 * 3600e3;
  const tocca = () => { try { localStorage.setItem(K, String(Date.now())) } catch (_) {} };
  // non scatta quando si arriva da un link email (invito o recupero password): la sessione nuova è appena nata
  const daLink = /access_token|type=(invite|recovery|signup|magiclink)|imposta=1/.test(location.hash + location.search);
  try { const v = +localStorage.getItem(K); if (!daLink && v && Date.now() - v > LIM) { SB.auth.signOut({ scope: 'local' }).catch(() => {}); } } catch (_) {}
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, tocca, { passive: true })); tocca();
})();

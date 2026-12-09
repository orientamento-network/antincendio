// Sicurtech Antincendio · funzione "invita"
// Crea gli accessi su invito (la registrazione libera è disattivata):
//   azione "invita":  invia l'email di invito e crea il profilo
//                     - ruolo "cliente": lo può fare l'ufficio o un tecnico, serve cliente_id
//                     - ruolo "tecnico" o "admin": solo un amministratore
//   azione "reinvia": invia di nuovo l'email (invito o, se l'accesso è già attivo, recupero password)
//   azione "rimuovi": toglie l'accesso (cliente: ufficio o tecnico; tecnico/admin: solo amministratore)
// "Verify JWT" va DISATTIVATO: la funzione controlla da sola chi la chiama.
// Segreto facoltativo: SITO (indirizzo del sito, es. https://antincendio-sicurtech.netlify.app)
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  try {
    // Chiave di servizio: prima le chiavi segrete nuove (sb_secret_...), poi quella vecchia (service_role)
    let key = "";
    try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); key = k.default ?? Object.values(k)[0] ?? ""; } catch (_) { /* */ }
    if (!key) key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
    const sito = (Deno.env.get("SITO") || req.headers.get("origin") || "").replace(/\/$/, "");

    // Chi chiama?
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(token);
    const caller = u?.user?.id;
    if (!caller) return json({ error: "Accesso scaduto, entra di nuovo" }, 401);
    const { data: me, error: eMe } = await sb.from("profili").select("ruolo").eq("id", caller).maybeSingle();
    if (eMe) return json({ error: "Configurazione della funzione da completare (chiave di servizio): " + eMe.message }, 500);
    const staff = me?.ruolo === "admin" || me?.ruolo === "tecnico", admin = me?.ruolo === "admin";
    if (!staff) return json({ error: "Permesso negato" }, 403);

    const b = await req.json();
    const azione = String(b.azione || "invita");

    if (azione === "invita" || azione === "reinvia") {
      const email = String(b.email || "").trim().toLowerCase();
      if (!emailOk(email)) return json({ error: "Email non valida" }, 400);
      const ruolo = ["cliente", "tecnico", "admin"].includes(b.ruolo) ? b.ruolo : "cliente";
      if (ruolo !== "cliente" && !admin) return json({ error: "Solo un amministratore può invitare tecnici" }, 403);
      const cliente_id = ruolo === "cliente" ? String(b.cliente_id || "") : null;
      let azienda = "";
      if (ruolo === "cliente") {
        const { data: c } = await sb.from("clienti").select("id, data").eq("id", cliente_id).maybeSingle();
        if (!c) return json({ error: "Cliente non trovato" }, 400);
        azienda = String((c.data && c.data.nome) || "").slice(0, 160);
      }
      const nome = String(b.nome || "").slice(0, 120);
      const meta = ruolo === "cliente" ? { nome, azienda } : { nome, azienda: "Sicurtech", ruolo_azienda: ruolo === "admin" ? "Ufficio" : "Tecnico" };
      const redirectTo = sito + "/?imposta=1";

      // Esiste già un profilo con questa email?
      const { data: esist } = await sb.from("profili").select("id, ruolo, cliente_id, ultimo_accesso").eq("email", email).maybeSingle();
      if (esist) {
        if (esist.ruolo !== ruolo || (ruolo === "cliente" && esist.cliente_id !== cliente_id))
          return json({ error: "Questa email ha già un accesso con un altro ruolo o un'altra azienda" }, 409);
        await sb.auth.admin.updateUserById(esist.id, { user_metadata: meta });
        if (esist.ultimo_accesso) {
          const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
          if (error) return json({ error: error.message }, 400);
          return json({ ok: true, inviata: "recupero" });
        }
        const { error } = await sb.auth.admin.inviteUserByEmail(email, { redirectTo, data: meta });
        if (error) {
          // invito già accettato ma mai entrato: mandiamo il recupero password
          const r = await sb.auth.resetPasswordForEmail(email, { redirectTo });
          if (r.error) return json({ error: error.message }, 400);
          return json({ ok: true, inviata: "recupero" });
        }
        return json({ ok: true, inviata: "invito" });
      }

      const { data: inv, error } = await sb.auth.admin.inviteUserByEmail(email, { redirectTo, data: meta });
      if (error || !inv?.user) return json({ error: error?.message || "Invito non riuscito" }, 400);
      const { error: e2 } = await sb.from("profili").upsert({ id: inv.user.id, email, nome, ruolo, cliente_id });
      if (e2) return json({ error: e2.message }, 500);
      return json({ ok: true, inviata: "invito", id: inv.user.id });
    }

    if (azione === "rimuovi") {
      const id = String(b.id || "");
      if (id === caller) return json({ error: "Non puoi togliere l'accesso a te stesso" }, 400);
      const { data: p } = await sb.from("profili").select("ruolo").eq("id", id).maybeSingle();
      if (!p) return json({ error: "Utente non trovato" }, 404);
      if (p.ruolo !== "cliente" && !admin) return json({ error: "Solo un amministratore può togliere l'accesso a un tecnico" }, 403);
      const { error } = await sb.auth.admin.deleteUser(id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    return json({ error: "Azione sconosciuta" }, 400);
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});

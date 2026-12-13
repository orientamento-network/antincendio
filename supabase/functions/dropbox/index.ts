// Sicurtech Antincendio · funzione "dropbox"
// Archivia i PDF di registro e rapportini nella cartella del cliente su Dropbox:
//   <C1_COMMESSE_2022>/<5051_Nome azienda>/29.Service Impianti/29.04.Impianti antincendio/
//        29.04.01.Registro della manutenzione degli impianti antincendio/   ← registri (una revisione per file)
//        29.04.02.Rapporto di intervento sui presidi antincendio/           ← rapportini
// Le sottocartelle si riconoscono dal codice iniziale (29. / 29.04. / 29.04.01. / 29.04.02.):
// se esistono, anche con un nome scritto un po' diverso, si usano quelle; se mancano si creano.
// Non rinomina, non sposta e non cancella mai niente.
// "Verify JWT" va DISATTIVATO: la funzione controlla da sola che a chiamarla sia l'ufficio o un tecnico.
// Segreti (Edge Functions → Secrets):
//   DROPBOX_APP_KEY        = "App key" dell'app creata su dropbox.com/developers
//   DROPBOX_APP_SECRET     = "App secret" della stessa app
//   DROPBOX_REFRESH_TOKEN  = codice ottenuto da Impostazioni → Dropbox → Collega
//   DROPBOX_CARTELLA       = (facoltativo) percorso della cartella clienti, es. /C1_COMMESSE_2022
import { createClient } from "npm:@supabase/supabase-js@2";

const RADICE_NOME = "C1_COMMESSE_2022";
const L1 = { cod: ["29"], nome: "29.Service Impianti" };
const L2 = { cod: ["29", "04"], nome: "29.04.Impianti antincendio" };
const L3: Record<string, { cod: string[]; nome: string }> = {
  registro: { cod: ["29", "04", "01"], nome: "29.04.01.Registro della manutenzione degli impianti antincendio" },
  rapporto: { cod: ["29", "04", "02"], nome: "29.04.02.Rapporto di intervento sui presidi antincendio" },
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
class Errore extends Error { constructor(m: string, public st = 400) { super(m); } }

const KEY = () => (Deno.env.get("DROPBOX_APP_KEY") ?? "").trim();
const SECRET = () => (Deno.env.get("DROPBOX_APP_SECRET") ?? "").trim();
const REFRESH = () => (Deno.env.get("DROPBOX_REFRESH_TOKEN") ?? "").trim();

// ---- accesso a Dropbox ----
let tok = "", tokScad = 0, radice = "";
async function token() {
  if (tok && Date.now() < tokScad) return tok;
  if (!KEY() || !SECRET()) throw new Errore("Mancano i segreti DROPBOX_APP_KEY e DROPBOX_APP_SECRET", 500);
  if (!REFRESH()) throw new Errore("Dropbox non è ancora collegato: vai in Impostazioni → Dropbox → Collega", 500);
  const r = await fetch("https://api.dropboxapi.com/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: REFRESH(), client_id: KEY(), client_secret: SECRET() }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Errore("Collegamento a Dropbox non valido: ripeti Impostazioni → Dropbox → Collega", 500);
  tok = j.access_token; tokScad = Date.now() + (Number(j.expires_in || 3600) - 120) * 1000;
  return tok;
}
async function api(ep: string, arg?: unknown) {
  const h: Record<string, string> = { Authorization: "Bearer " + await token() };
  const init: RequestInit = { method: "POST", headers: h };
  if (arg !== undefined) { h["Content-Type"] = "application/json"; init.body = JSON.stringify(arg); }
  const r = await fetch("https://api.dropboxapi.com/2/" + ep, init);
  const txt = await r.text();
  let j: any = {}; try { j = JSON.parse(txt); } catch (_) { j = { error_summary: txt }; }
  if (!r.ok) { const e = new Errore(String(j.error_summary || r.status), r.status === 401 ? 500 : 400); (e as any).dbx = j; throw e; }
  return j;
}
// intestazione Dropbox-API-Arg: i caratteri non ASCII (à, è…) vanno scritti come \uXXXX
const argHdr = (o: unknown) => JSON.stringify(o).replace(/[\u007f-￿]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));

async function cartelle(path: string) {
  const out: { name: string; path: string }[] = [];
  let j = await api("files/list_folder", { path, limit: 2000 });
  for (;;) {
    for (const e of j.entries || []) if (e[".tag"] === "folder") out.push({ name: e.name, path: e.path_display });
    if (!j.has_more) break;
    j = await api("files/list_folder/continue", { cursor: j.cursor });
  }
  return out;
}
async function trovaRadice() {
  if (radice) return radice;
  const env = (Deno.env.get("DROPBOX_CARTELLA") ?? "").trim();
  if (env) {
    const p = "/" + env.replace(/^\/+|\/+$/g, "");
    try { const m = await api("files/get_metadata", { path: p }); if (m[".tag"] === "folder") return (radice = m.path_display); } catch (_) { /* */ }
    throw new Errore(`Su Dropbox non trovo la cartella ${p} (segreto DROPBOX_CARTELLA)`);
  }
  try { const m = await api("files/get_metadata", { path: "/" + RADICE_NOME }); if (m[".tag"] === "folder") return (radice = m.path_display); } catch (_) { /* */ }
  const s = await api("files/search_v2", { query: RADICE_NOME, options: { filename_only: true, max_results: 50 } });
  const trov = (s.matches || []).map((x: any) => x.metadata?.metadata).filter((m: any) => m && m[".tag"] === "folder" && String(m.name).toLowerCase() === RADICE_NOME.toLowerCase())
    .sort((a: any, b: any) => a.path_lower.length - b.path_lower.length);
  if (!trov.length) throw new Errore(`Su Dropbox non trovo la cartella ${RADICE_NOME}`);
  return (radice = trov[0].path_display);
}
const nomeOk = (n: unknown) => {
  const s = String(n ?? "").trim();
  if (!s || s.length > 200 || /[\\/:*?"<>|]/.test(s) || /^\.+$/.test(s)) throw new Errore("Nome della cartella non valido");
  return s;
};
const reCod = (cod: string[]) => new RegExp("^\\s*" + cod.join("\\s*\\.\\s*") + "(?!\\d)(?!\\s*\\.\\s*\\d)", "i");
async function sotto(parent: string, liv: { cod: string[]; nome: string }, create: string[]) {
  const re = reCod(liv.cod);
  const f = (await cartelle(parent)).filter((x) => re.test(x.name)).sort((a, b) => a.name.localeCompare(b.name));
  const esatta = f.find((x) => x.name.toLowerCase() === liv.nome.toLowerCase());
  if (esatta || f[0]) return (esatta || f[0]).path;
  const p = parent + "/" + liv.nome;
  try { await api("files/create_folder_v2", { path: p, autorename: false }); create.push(liv.nome); }
  catch (e) { if (!/conflict/.test(String((e as Error).message))) throw e; }
  return p;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  try {
    let key = "";
    try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); key = k.default ?? Object.values(k)[0] ?? ""; } catch (_) { /* */ }
    if (!key) key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt);
    if (!u?.user?.id) return json({ error: "Accesso scaduto, entra di nuovo" }, 401);
    const { data: me } = await sb.from("profili").select("ruolo").eq("id", u.user.id).maybeSingle();
    const admin = me?.ruolo === "admin";
    if (!admin && me?.ruolo !== "tecnico") return json({ error: "Permesso negato" }, 403);

    const b = await req.json().catch(() => ({}));
    const solo = () => { if (!admin) throw new Errore("Solo l'amministrazione può farlo", 403); };

    switch (b.azione) {
      // 1) indirizzo della pagina Dropbox dove autorizzare l'app
      case "link": {
        solo();
        if (!KEY() || !SECRET()) throw new Errore("Prima inserisci in Supabase i segreti DROPBOX_APP_KEY e DROPBOX_APP_SECRET");
        return json({ url: "https://www.dropbox.com/oauth2/authorize?" + new URLSearchParams({ client_id: KEY(), response_type: "code", token_access_type: "offline" }) });
      }
      // 2) codice di autorizzazione → refresh token da salvare come segreto DROPBOX_REFRESH_TOKEN
      case "collega": {
        solo();
        const r = await fetch("https://api.dropboxapi.com/oauth2/token", {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ grant_type: "authorization_code", code: String(b.codice || "").trim(), client_id: KEY(), client_secret: SECRET() }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.refresh_token) throw new Errore("Codice non valido o scaduto: ripeti dal pulsante «Apri Dropbox»");
        return json({ refresh_token: j.refresh_token });
      }
      // 3) verifica del collegamento
      case "stato": {
        const a = await api("users/get_current_account");
        const rad = await trovaRadice();
        return json({ ok: true, account: a?.name?.display_name || "", email: a?.email || "", radice: rad });
      }
      // 4) elenco delle cartelle clienti (per l'abbinamento)
      case "elenco": {
        const rad = await trovaRadice();
        return json({ radice: rad, cartelle: (await cartelle(rad)).map((x) => x.name).sort((a, c) => a.localeCompare(c, "it")) });
      }
      // 5) nuova cartella cliente (es. 5052_Nome azienda)
      case "crea_cliente": {
        solo();
        const n = nomeOk(b.nome), rad = await trovaRadice();
        try { await api("files/create_folder_v2", { path: rad + "/" + n, autorename: false }); }
        catch (e) { if (/conflict/.test(String((e as Error).message))) throw new Errore("Esiste già una cartella con questo nome"); throw e; }
        return json({ ok: true, nome: n });
      }
      // 6) carica un PDF nella cartella del cliente
      case "carica": {
        const liv = L3[b.tipo]; if (!liv) throw new Errore("Tipo di documento non valido");
        const cart = nomeOk(b.cartella);
        const file = nomeOk(b.nome); if (!/\.pdf$/i.test(file)) throw new Errore("Il file deve essere un PDF");
        const dati = Uint8Array.from(atob(String(b.base64 || "")), (c) => c.charCodeAt(0));
        if (!dati.length) throw new Errore("File vuoto");
        if (dati.length > 40 * 1024 * 1024) throw new Errore("File troppo pesante");
        const rad = await trovaRadice(), base = rad + "/" + cart;
        try { const m = await api("files/get_metadata", { path: base }); if (m[".tag"] !== "folder") throw 0; }
        catch (_) { throw new Errore(`Su Dropbox non trovo più la cartella «${cart}»: controlla l'abbinamento nella scheda del cliente`); }
        const create: string[] = [];
        const p1 = await sotto(base, L1, create), p2 = await sotto(p1, L2, create), p3 = await sotto(p2, liv, create);
        const r = await fetch("https://content.dropboxapi.com/2/files/upload", {
          method: "POST",
          headers: { Authorization: "Bearer " + await token(), "Content-Type": "application/octet-stream", "Dropbox-API-Arg": argHdr({ path: p3 + "/" + file, mode: "overwrite", mute: true }) },
          body: dati,
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Errore("Caricamento non riuscito: " + (j.error_summary || r.status));
        return json({ ok: true, percorso: j.path_display, create });
      }
    }
    return json({ error: "Azione non valida" }, 400);
  } catch (e) {
    const er = e as Errore;
    return json({ error: er.message || String(e) }, er.st || 500);
  }
});

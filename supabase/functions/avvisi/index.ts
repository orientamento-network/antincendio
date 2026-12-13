// Sicurtech Antincendio · funzione "avvisi"
// 1) Manda una mail quando un articolo di un magazzino va sotto la scorta minima o si esaurisce.
// 2) (tipo "documenti") Manda al cliente rapportino e/o registro in PDF dopo un intervento,
//    con copia nascosta alla sede e risposte indirizzate alla sede.
//   Magazzino di Varese  → varese@orientamento-group.com
//   Magazzino di Messina → service@orientamento-group.com
// Parte dalla casella Google indicata nei segreti, tramite Gmail (porta 465).
// "Verify JWT" va DISATTIVATO: la funzione controlla da sola che a chiamarla sia l'ufficio o un tecnico.
// Segreti da impostare in Supabase (Edge Functions → Secrets):
//   GMAIL_USER          = service@orientamento-group.com
//   GMAIL_APP_PASSWORD  = password per le app di 16 lettere creata su myaccount.google.com/apppasswords
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const DEST: Record<string, string> = {
  Varese: "varese@orientamento-group.com",
  Messina: "service@orientamento-group.com",
};
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (x: unknown) =>
  String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const t = (x: unknown, n = 200) => String(x ?? "").slice(0, n);
const num = (x: unknown) => (Number.isFinite(+(x as number)) ? (+(x as number)).toLocaleString("it-IT", { maximumFractionDigits: 2 }) : "—");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  try {
    let key = "";
    try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); key = k.default ?? Object.values(k)[0] ?? ""; } catch (_) { /* */ }
    if (!key) key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false } });

    // solo ufficio e tecnici
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(token);
    const caller = u?.user?.id;
    if (!caller) return json({ error: "Accesso scaduto, entra di nuovo" }, 401);
    const { data: me } = await sb.from("profili").select("ruolo, nome, cognome, email").eq("id", caller).maybeSingle();
    if (me?.ruolo !== "admin" && me?.ruolo !== "tecnico") return json({ error: "Permesso negato" }, 403);

    const user = Deno.env.get("GMAIL_USER") ?? "", pass = (Deno.env.get("GMAIL_APP_PASSWORD") ?? "").replace(/\s+/g, "");
    if (!user || !pass) return json({ error: "Mancano i segreti GMAIL_USER e GMAIL_APP_PASSWORD" }, 500);

    const b = await req.json();
    const sede = b.sede === "Varese" ? "Varese" : "Messina";

    // ---- documenti al cliente ----
    if (b.tipo === "documenti") {
      const ok = (e: string) => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(e);
      const a = (Array.isArray(b.a) ? b.a : String(b.a || "").split(/[,;\s]+/)).map((x: string) => String(x).trim()).filter(Boolean);
      if (!a.length || a.length > 6 || !a.every(ok)) return json({ error: "Controlla gli indirizzi email del destinatario" }, 400);
      const all = (Array.isArray(b.allegati) ? b.allegati : []).slice(0, 4).map((x: Record<string, unknown>) => ({
        filename: t(x.nome, 180).replace(/[\\/:*?"<>|]/g, "") || "documento.pdf", content: String(x.base64 || ""), encoding: "base64", contentType: "application/pdf",
      })).filter((x: { content: string }) => x.content);
      if (!all.length) return json({ error: "Nessun allegato" }, 400);
      const peso = all.reduce((n: number, x: { content: string }) => n + x.content.length * 0.75, 0);
      if (peso > 20 * 1024 * 1024) return json({ error: "Allegati troppo pesanti (oltre 20 MB)" }, 400);
      const oggetto = t(b.oggetto, 250) || "Documenti antincendio";
      const testo = t(b.testo, 8000);
      const htmlD = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"></head><body style="margin:0;padding:0;background:#f1ede6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1ede6"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#fff;border:1px solid #e7e1d6;border-radius:18px"><tr><td style="padding:28px 26px">
<div style="width:44px;height:4px;background:#c42424;border-radius:4px;margin-bottom:18px"></div>
<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1b1b1d">${esc(testo).replace(/\n/g, "<br>")}</div>
<p style="font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#777;margin:20px 0 0;border-top:1px solid #eee;padding-top:12px">In allegato: ${all.map((x: { filename: string }) => esc(x.filename)).join(" · ")}</p>
</td></tr></table>
<p style="font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#8a8a8a;margin:16px 0 0">Sicurtech · un marchio di Orientamento Group s.r.l.</p>
</td></tr></table></body></html>`;
      const txD = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
      await txD.sendMail({ from: `"Sicurtech · Orientamento" <${user}>`, to: a.join(", "), bcc: DEST[sede], replyTo: DEST[sede], subject: oggetto, text: testo, html: htmlD, attachments: all });
      return json({ ok: true, a: a.join(", ") });
    }
    const righe = (Array.isArray(b.articoli) ? b.articoli : []).slice(0, 50).map((a: Record<string, unknown>) => ({
      codice: t(a.codice, 40), nome: t(a.nome), um: t(a.um, 10) || "pz", fornitore: t(a.fornitore, 120),
      giacenza: a.giacenza, minimo: a.minimo, esaurito: !!a.esaurito,
    }));
    if (!righe.length) return json({ error: "Nessun articolo" }, 400);
    const chi = [me?.cognome, me?.nome].filter(Boolean).join(" ") || me?.email || "";
    const es = righe.filter((r) => r.esaurito).length;
    const oggetto = righe.length === 1
      ? `Magazzino di ${sede}: ${righe[0].nome} ${righe[0].esaurito ? "esaurito" : "sotto la scorta minima"}`
      : `Magazzino di ${sede}: ${righe.length} articoli da riordinare`;

    const F = "font-family:Helvetica,Arial,sans-serif";
    const tr = righe.map((r) => `<tr>
<td style="padding:8px 10px;border-bottom:1px solid #eee;${F};font-size:13px;color:#555">${esc(r.codice || "—")}</td>
<td style="padding:8px 10px;border-bottom:1px solid #eee;${F};font-size:14px;color:#1b1b1d"><b>${esc(r.nome)}</b>${r.fornitore ? `<br><span style="font-size:12px;color:#777">Fornitore: ${esc(r.fornitore)}</span>` : ""}</td>
<td style="padding:8px 10px;border-bottom:1px solid #eee;${F};font-size:14px;text-align:right;color:${r.esaurito ? "#c42424" : "#b45f06"}"><b>${num(r.giacenza)}</b> ${esc(r.um)}</td>
<td style="padding:8px 10px;border-bottom:1px solid #eee;${F};font-size:13px;text-align:right;color:#555">${r.minimo == null || r.minimo === "" ? "—" : num(r.minimo)}</td>
<td style="padding:8px 10px;border-bottom:1px solid #eee;${F};font-size:12px"><span style="padding:3px 8px;border-radius:20px;background:${r.esaurito ? "#fbe4e4;color:#c42424" : "#fdf0dc;color:#b45f06"}">${r.esaurito ? "Esaurito" : "Sotto scorta"}</span></td></tr>`).join("");
    const html = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"></head><body style="margin:0;padding:0;background:#f1ede6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1ede6"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fff;border:1px solid #e7e1d6;border-radius:18px"><tr><td style="padding:28px 26px">
<div style="width:44px;height:4px;background:#c42424;border-radius:4px;margin-bottom:18px"></div>
<h1 style="margin:0 0 6px;${F};font-size:20px;color:#1b1b1d">Magazzino di ${esc(sede)}: da riordinare</h1>
<p style="margin:0 0 18px;${F};font-size:14px;color:#555">${es ? `${es} ${es === 1 ? "articolo esaurito" : "articoli esauriti"}` : ""}${es && righe.length - es ? " · " : ""}${righe.length - es ? `${righe.length - es} sotto la scorta minima` : ""}, dopo un movimento registrato${chi ? " da " + esc(chi) : ""}.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
<tr><th align="left" style="padding:6px 10px;${F};font-size:11px;color:#888;text-transform:uppercase">Codice</th><th align="left" style="padding:6px 10px;${F};font-size:11px;color:#888;text-transform:uppercase">Articolo</th><th align="right" style="padding:6px 10px;${F};font-size:11px;color:#888;text-transform:uppercase">Giacenza</th><th align="right" style="padding:6px 10px;${F};font-size:11px;color:#888;text-transform:uppercase">Minimo</th><th></th></tr>
${tr}</table>
</td></tr></table>
<p style="${F};font-size:12px;color:#8a8a8a;margin:16px 0 0">Sicurtech · un marchio di Orientamento Group s.r.l. · avviso automatico del gestionale antincendio</p>
</td></tr></table></body></html>`;
    const testo = `Magazzino di ${sede}: da riordinare\n\n` + righe.map((r) =>
      `- ${r.codice ? r.codice + " · " : ""}${r.nome}: ${num(r.giacenza)} ${r.um}${r.minimo == null || r.minimo === "" ? "" : " (minimo " + num(r.minimo) + ")"} · ${r.esaurito ? "ESAURITO" : "sotto scorta"}${r.fornitore ? " · fornitore " + r.fornitore : ""}`).join("\n");

    const tx = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    await tx.sendMail({ from: `"Sicurtech Magazzino" <${user}>`, to: DEST[sede], subject: oggetto, text: testo, html });
    return json({ ok: true, a: DEST[sede] });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});

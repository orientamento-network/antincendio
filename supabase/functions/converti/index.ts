// Sicurtech · funzione "converti"
// Riceve un documento Word già compilato dalla piattaforma (registro o rapportino, in base64) e lo converte in PDF
// con CloudConvert, mantenendo grafica e font del modello.
// Restituisce il PDF (base64) e il conteggio delle pagine per il verbale.
//
// Segreti da impostare in Supabase (Edge Functions → Secrets):
//   CLOUDCONVERT_KEY   chiave API di CloudConvert (scope task.read + task.write)
//   CC_ENGINE          facoltativo: motore di conversione (es. "office"); vuoto = predefinito
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const risposta = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

function b64(buf: ArrayBuffer) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    // Solo ufficio e tecnici: la conversione consuma crediti
    let sk = '';
    try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); sk = k.default ?? Object.values(k)[0] ?? ''; } catch (_) { /* */ }
    if (!sk) sk = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, sk, { auth: { persistSession: false } });
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await sb.auth.getUser(token);
    if (!u?.user) return risposta({ error: 'Accesso scaduto: rientra nel gestionale' }, 401);
    const { data: me } = await sb.from('profili').select('ruolo').eq('id', u.user.id).maybeSingle();
    if (!(me?.ruolo === 'admin' || me?.ruolo === 'tecnico')) return risposta({ error: 'Permesso negato' }, 403);

    const key = Deno.env.get('CLOUDCONVERT_KEY');
    if (!key) return risposta({ error: 'Manca la chiave CLOUDCONVERT_KEY nei segreti delle funzioni' }, 500);

    const { docx, nome } = await req.json();
    if (!docx) return risposta({ error: 'Documento mancante' }, 400);

    const engine = Deno.env.get('CC_ENGINE');
    const job = await fetch('https://sync.api.cloudconvert.com/v2/jobs', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tasks: {
          carica: { operation: 'import/base64', file: docx, filename: (nome || 'registro') + '.docx' },
          converti: { operation: 'convert', input: 'carica', input_format: 'docx', output_format: 'pdf', ...(engine ? { engine } : {}) },
          esporta: { operation: 'export/url', input: 'converti' },
        },
      }),
    });
    const j = await job.json().catch(() => ({}));
    const tasks = j?.data?.tasks || [];
    const err = tasks.find((t: any) => t.status === 'error');
    if (!job.ok || err) return risposta({ error: 'Conversione non riuscita: ' + (err?.message || j?.message || job.status) }, 502);
    const url = tasks.find((t: any) => t.operation === 'export/url')?.result?.files?.[0]?.url;
    if (!url) return risposta({ error: 'Conversione non riuscita: nessun file' }, 502);
    const pdf = await (await fetch(url)).arrayBuffer();

    // Pagine per il verbale: totale meno le pagine degli allegati
    let pagine = null, totale = null;
    try {
      const { extractText, getDocumentProxy } = await import('npm:unpdf@0.12.1');
      const doc = await getDocumentProxy(new Uint8Array(pdf.slice(0)));
      const { totalPages, text } = await extractText(doc, { mergePages: false });
      totale = totalPages;
      const norm = (s: string) => s.replace(/\s+/g, ' ');
      const pa = (text as string[]).findIndex((t, i) => i > 1 && /Ditte che effettuano gli interventi/i.test(norm(t)));
      const pv = (text as string[]).findIndex((t) => /Il sottoscritto .* in qualit/i.test(norm(t)));
      if (pa > 0 && pv > pa) pagine = totalPages - (pv - pa);
    } catch (_) { /* il conteggio è facoltativo */ }

    return risposta({ pdf: b64(pdf), pagine, totale });
  } catch (e) {
    return risposta({ error: 'Errore: ' + ((e as Error).message || e) }, 500);
  }
});

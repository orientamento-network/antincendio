# Sicurtech Antincendio

Gestionale della manutenzione dei presidi antincendio (estintori, idranti e naspi, porte tagliafuoco, maniglioni antipanico) con area riservata per i clienti.

| Componente | Servizio |
|---|---|
| Account, database, permessi | Supabase, progetto `antincendio` (regione UE – Francoforte) |
| Pubblicazione del sito | Netlify, da questo archivio (`site/`) |
| Email di invito e recupero password | Supabase con SMTP Google dello studio |

## Pagine

- `site/index.html` – accesso, recupero password, scelta della password dopo l'invito.
- `site/gestionale.html` – gestionale per ufficio e tecnici (dashboard, clienti, agenda, magazzino, rapportini, interventi, richieste, analisi, impostazioni).
- `site/cliente.html` – area clienti: riepilogo, presidi e scadenze, rapportini e registro, prossima visita, richieste di intervento.
- `site/lib/sb.js` – indirizzo e chiave pubblica del progetto Supabase.
- `site/lib/shim.js` – collega il gestionale alle tabelle Supabase.

## Ruoli

| Ruolo | Cosa vede |
|---|---|
| admin (ufficio) | tutto; invita tecnici e clienti |
| tecnico | tutto il gestionale; invita clienti |
| cliente | solo i dati della propria azienda; invia richieste |

Non esiste la registrazione libera: gli accessi si creano solo su invito dal gestionale.
Importi, condizioni economiche e note interne dei clienti stanno nella tabella `riservati`, che i clienti non possono leggere.

## Configurazione Supabase

1. `supabase/01_schema.sql` – tabelle, regole di accesso, tempo reale. Da eseguire una volta nell'editor SQL.
2. `supabase/02_admin.sql` – primo amministratore (dopo averlo creato in Authentication → Users).
3. `supabase/functions/invita/` – funzione degli inviti ("Verify JWT" disattivato; segreto facoltativo `SITO`).
4. `supabase/email/` – modelli delle email di invito e recupero password.
5. Authentication → Sign In / Providers: **disattivare "Allow new users to sign up"**.
6. Authentication → URL Configuration: Site URL = indirizzo Netlify; Redirect URLs = `https://<sito>/**`.

`.github/workflows/supabase-sveglia.yml` legge ogni giorno la tabella `sveglia` per non far mettere in pausa il progetto gratuito.

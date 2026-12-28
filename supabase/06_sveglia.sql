-- Sicurtech Antincendio · sveglia più robusta per il piano gratuito di Supabase
-- Supabase mette in pausa i progetti gratuiti dopo 7 giorni con poca attività.
-- La sola lettura giornaliera della tabella "sveglia" a volte non basta: questa funzione
-- scrive l'ora dell'ultimo controllo nell'unica riga della tabella, così il database
-- registra una vera attività. Non tocca nessun altro dato.
alter table public.sveglia add column if not exists ultimo timestamptz;

create or replace function public.sveglia_ping() returns timestamptz
language sql security definer set search_path = public as
$$ update public.sveglia set ultimo = now() where id = 1 returning ultimo $$;

revoke all on function public.sveglia_ping() from public;
grant execute on function public.sveglia_ping() to anon, authenticated;

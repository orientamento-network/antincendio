-- ============================================================
-- Sicurtech Antincendio · schema del database (Supabase)
-- Da eseguire UNA VOLTA nell'editor SQL del progetto Supabase "antincendio".
--
-- Ruoli:
--   admin   = ufficio, gestisce tutto e invita tecnici
--   tecnico = vede e modifica tutto il gestionale (come l'ufficio)
--   cliente = vede solo i dati della propria azienda e invia richieste
-- ============================================================

-- ---------- Profili degli utenti ----------
create table if not exists public.profili (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text default '',
  ruolo text not null default 'cliente' check (ruolo in ('admin','tecnico','cliente')),
  cliente_id text,
  creato timestamptz not null default now(),
  ultimo_accesso timestamptz
);

-- Funzioni di aiuto per le regole di accesso (non leggibili dall'esterno)
create or replace function public.mio_ruolo() returns text
language sql stable security definer set search_path = public as
$$ select ruolo from public.profili where id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select ruolo in ('admin','tecnico') from public.profili where id = auth.uid()), false) $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select ruolo = 'admin' from public.profili where id = auth.uid()), false) $$;

create or replace function public.mio_cliente() returns text
language sql stable security definer set search_path = public as
$$ select cliente_id from public.profili where id = auth.uid() and ruolo = 'cliente' $$;

-- Solo un amministratore può cambiare ruolo o azienda di un profilo
-- (dall'editor SQL di Supabase, dove non c'è un utente collegato, è sempre permesso)
create or replace function public.proteggi_profilo() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.ruolo is distinct from old.ruolo or new.cliente_id is distinct from old.cliente_id or new.email is distinct from old.email) then
    raise exception 'Solo un amministratore può cambiare ruolo, azienda o email';
  end if;
  return new;
end $$;
drop trigger if exists proteggi_profilo on public.profili;
create trigger proteggi_profilo before update on public.profili for each row execute function public.proteggi_profilo();

alter table public.profili enable row level security;
drop policy if exists profili_leggi on public.profili;
create policy profili_leggi on public.profili for select to authenticated
  using (id = auth.uid() or public.is_staff());
drop policy if exists profili_modifica on public.profili;
create policy profili_modifica on public.profili for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
drop policy if exists profili_elimina on public.profili;
create policy profili_elimina on public.profili for delete to authenticated using (public.is_admin());

-- ---------- Dati del gestionale ----------
-- Ogni tabella conserva un "documento" (data) per riga, come nel prototipo.
-- cliente_id serve alle regole di accesso: il cliente vede solo le righe della sua azienda.
do $$
declare t text;
begin
  foreach t in array array['clienti','presidi','interventi','agenda','articoli','movimenti','fornitori','marche','impostazioni'] loop
    execute format('create table if not exists public.%I (
      id text primary key,
      cliente_id text,
      data jsonb not null default ''{}''::jsonb,
      aggiornato timestamptz not null default now(),
      aggiornato_da uuid default auth.uid()
    )', t);
    execute format('create index if not exists %I on public.%I (cliente_id)', t || '_cliente_idx', t);
    execute format('alter table public.%I enable row level security', t);
    -- Ufficio e tecnici: tutto
    execute format('drop policy if exists staff_tutto on public.%I', t);
    execute format('create policy staff_tutto on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Il cliente legge solo i dati della propria azienda
drop policy if exists cliente_legge on public.clienti;
create policy cliente_legge on public.clienti for select to authenticated using (id = public.mio_cliente());
drop policy if exists cliente_legge on public.presidi;
create policy cliente_legge on public.presidi for select to authenticated using (cliente_id = public.mio_cliente());
drop policy if exists cliente_legge on public.interventi;
create policy cliente_legge on public.interventi for select to authenticated using (cliente_id = public.mio_cliente());
drop policy if exists cliente_legge on public.agenda;
create policy cliente_legge on public.agenda for select to authenticated using (cliente_id = public.mio_cliente());
-- Marche (per mostrare i presidi) e impostazioni di calcolo delle scadenze: leggibili da tutti gli utenti collegati
drop policy if exists tutti_leggono on public.marche;
create policy tutti_leggono on public.marche for select to authenticated using (true);
drop policy if exists cliente_legge on public.impostazioni;
create policy cliente_legge on public.impostazioni for select to authenticated using (id in ('periodicita','numerazione'));

-- ---------- Dati riservati all'ufficio ----------
-- Importi degli interventi, condizioni economiche e note interne dei clienti:
-- stanno qui, così il cliente non li vede mai.
create table if not exists public.riservati (
  tabella text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  aggiornato timestamptz not null default now(),
  primary key (tabella, id)
);
alter table public.riservati enable row level security;
drop policy if exists staff_tutto on public.riservati;
create policy staff_tutto on public.riservati for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------- Richieste dei clienti ----------
create table if not exists public.richieste (
  id uuid primary key default gen_random_uuid(),
  cliente_id text not null,
  utente uuid references auth.users(id) on delete set null default auth.uid(),
  tipo text not null default 'Altro',
  presidio_id text,
  testo text not null check (char_length(testo) between 3 and 4000),
  urgente boolean not null default false,
  stato text not null default 'nuova' check (stato in ('nuova','in lavorazione','chiusa')),
  risposta text default '',
  creata timestamptz not null default now(),
  aggiornata timestamptz not null default now()
);
create index if not exists richieste_cliente_idx on public.richieste (cliente_id);
alter table public.richieste enable row level security;
drop policy if exists staff_tutto on public.richieste;
create policy staff_tutto on public.richieste for all to authenticated using (public.is_staff()) with check (public.is_staff());
drop policy if exists cliente_legge on public.richieste;
create policy cliente_legge on public.richieste for select to authenticated using (cliente_id = public.mio_cliente());
drop policy if exists cliente_scrive on public.richieste;
create policy cliente_scrive on public.richieste for insert to authenticated
  with check (cliente_id = public.mio_cliente() and utente = auth.uid() and stato = 'nuova' and coalesce(risposta,'') = '');

-- ---------- Aggiornamento automatico di "aggiornato" ----------
create or replace function public.tocca() returns trigger language plpgsql as
$$ begin new.aggiornato := now(); new.aggiornato_da := auth.uid(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['clienti','presidi','interventi','agenda','articoli','movimenti','fornitori','marche','impostazioni'] loop
    execute format('drop trigger if exists tocca on public.%I', t);
    execute format('create trigger tocca before update on public.%I for each row execute function public.tocca()', t);
  end loop;
end $$;

-- ---------- Permessi di base ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
grant execute on function public.is_staff(), public.is_admin(), public.mio_cliente(), public.mio_ruolo() to authenticated;

-- ---------- Tabella "sveglia" ----------
-- Una riga pubblica che il controllo giornaliero di GitHub legge per tenere attivo il progetto gratuito.
create table if not exists public.sveglia (id int primary key, nota text);
insert into public.sveglia values (1, 'ok') on conflict do nothing;
alter table public.sveglia enable row level security;
drop policy if exists tutti on public.sveglia;
create policy tutti on public.sveglia for select to anon, authenticated using (true);
grant select on public.sveglia to anon;

-- ---------- Aggiornamenti in tempo reale ----------
-- Quando un collega salva, gli altri vedono il cambiamento senza ricaricare.
do $$
declare t text;
begin
  foreach t in array array['clienti','presidi','interventi','agenda','articoli','movimenti','fornitori','marche','impostazioni','riservati','richieste','profili'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Controllo finale: deve elencare 13 tabelle
select table_name from information_schema.tables where table_schema = 'public' order by 1;

-- Permessi per la funzione degli inviti (chiave di servizio)
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

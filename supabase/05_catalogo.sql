-- Sicurtech · Catalogo del magazzino
-- Elenco degli articoli trattati (denominazione, codice, categoria) da cui si sceglie cosa entra in magazzino.
-- Lo vedono e lo modificano solo ufficio e tecnici.

create table if not exists public.catalogo (
  id text primary key,
  cliente_id text,
  data jsonb not null default '{}'::jsonb,
  aggiornato timestamptz not null default now(),
  aggiornato_da uuid default auth.uid()
);
alter table public.catalogo enable row level security;

drop policy if exists staff_tutto on public.catalogo;
create policy staff_tutto on public.catalogo for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop trigger if exists tocca on public.catalogo;
create trigger tocca before update on public.catalogo for each row execute function public.tocca();

grant select, insert, update, delete on public.catalogo to authenticated;
grant all on public.catalogo to service_role;

do $$ begin
  alter publication supabase_realtime add table public.catalogo;
exception when duplicate_object then null;
end $$;

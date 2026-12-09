-- Sicurtech Antincendio · anagrafica delle persone (nome, cognome, codice fiscale, nascita, qualifica, telefono)
alter table public.profili add column if not exists cognome text default '';
alter table public.profili add column if not exists cf text;
alter table public.profili add column if not exists nascita date;
alter table public.profili add column if not exists sesso text check (sesso in ('M','F'));
alter table public.profili add column if not exists luogo text;
alter table public.profili add column if not exists qualifica text;
alter table public.profili add column if not exists telefono text;

-- Ufficio e tecnici possono completare e correggere l'anagrafica delle persone dei clienti
drop policy if exists profili_staff_clienti on public.profili;
create policy profili_staff_clienti on public.profili for update to authenticated
  using (public.is_staff() and ruolo = 'cliente') with check (public.is_staff() and ruolo = 'cliente');

-- Una persona del cliente può cambiare da sola solo il proprio telefono: i dati anagrafici li gestisce Sicurtech
create or replace function public.proteggi_profilo() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.ruolo is distinct from old.ruolo or new.cliente_id is distinct from old.cliente_id or new.email is distinct from old.email) then
    raise exception 'Solo un amministratore può cambiare ruolo, azienda o email';
  end if;
  if auth.uid() is not null and old.ruolo = 'cliente' and not public.is_staff()
     and (new.nome is distinct from old.nome or new.cognome is distinct from old.cognome or new.cf is distinct from old.cf
          or new.nascita is distinct from old.nascita or new.sesso is distinct from old.sesso or new.luogo is distinct from old.luogo
          or new.qualifica is distinct from old.qualifica) then
    raise exception 'I dati anagrafici possono essere modificati solo da Sicurtech';
  end if;
  return new;
end $$;

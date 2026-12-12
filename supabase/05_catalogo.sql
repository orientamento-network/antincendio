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

-- Articoli di base (codici e nomi modificabili dal gestionale)
insert into public.catalogo (id, data) values
  ('base-001', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P1', 'nome', 'Estintore a polvere 1 kg 8A 34BC', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-002', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P2', 'nome', 'Estintore a polvere 2 kg 13A 89BC', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-003', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P3', 'nome', 'Estintore a polvere 3 kg 21A 113BC', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-004', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P6', 'nome', 'Estintore a polvere 6 kg 34A 233BC', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-005', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P9', 'nome', 'Estintore a polvere 9 kg 55A 233BC', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-006', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P12', 'nome', 'Estintore a polvere 12 kg 55A 233BC', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-007', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P30C', 'nome', 'Estintore carrellato a polvere 30 kg', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-008', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-P50C', 'nome', 'Estintore carrellato a polvere 50 kg', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-009', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-C2', 'nome', 'Estintore a CO₂ 2 kg 34B', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-010', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-C5', 'nome', 'Estintore a CO₂ 5 kg 113B', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-011', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-C18C', 'nome', 'Estintore carrellato a CO₂ 18 kg', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-012', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-C27C', 'nome', 'Estintore carrellato a CO₂ 27 kg', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-013', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-S2', 'nome', 'Estintore a schiuma 2 l', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-014', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-S6', 'nome', 'Estintore a schiuma 6 l 27A 233B', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-015', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-S9', 'nome', 'Estintore a schiuma 9 l 34A 233B', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-016', jsonb_build_object('cat', 'Estintori', 'codice', 'EST-H6', 'nome', 'Estintore idrico 6 l', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-017', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'IDR-45', 'nome', 'Idrante UNI 45 in cassetta completo', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-018', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'IDR-70', 'nome', 'Idrante UNI 70 in cassetta completo', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-019', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'NAS-25', 'nome', 'Naspo DN 25 completo', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-020', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'IDR-SOP', 'nome', 'Idrante soprasuolo', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-021', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'MAN-45-20', 'nome', 'Manichetta UNI 45 da 20 m', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-022', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'MAN-45-25', 'nome', 'Manichetta UNI 45 da 25 m', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-023', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'MAN-70-20', 'nome', 'Manichetta UNI 70 da 20 m', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-024', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'LAN-45', 'nome', 'Lancia UNI 45', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-025', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'LAN-70', 'nome', 'Lancia UNI 70', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-026', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'RUB-45', 'nome', 'Rubinetto idrante UNI 45', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-027', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'RUB-70', 'nome', 'Rubinetto idrante UNI 70', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-028', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'CAS-45', 'nome', 'Cassetta per idrante UNI 45', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-029', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'LAS-SC', 'nome', 'Lastra safe crash per cassetta', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-030', jsonb_build_object('cat', 'Idranti e manichette', 'codice', 'ATT-VVF', 'nome', 'Attacco motopompa VVF', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-031', jsonb_build_object('cat', 'Porte e maniglioni', 'codice', 'MAN-AP1', 'nome', 'Maniglione antipanico a barra – porta 1 anta', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-032', jsonb_build_object('cat', 'Porte e maniglioni', 'codice', 'MAN-AP2', 'nome', 'Maniglione antipanico a barra – porta 2 ante', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-033', jsonb_build_object('cat', 'Porte e maniglioni', 'codice', 'MAN-PUSH', 'nome', 'Maniglione antipanico a push bar', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-034', jsonb_build_object('cat', 'Porte e maniglioni', 'codice', 'CHI-AER', 'nome', 'Chiudiporta aereo', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-035', jsonb_build_object('cat', 'Porte e maniglioni', 'codice', 'ELM-TRAT', 'nome', 'Elettromagnete di trattenuta', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-036', jsonb_build_object('cat', 'Porte e maniglioni', 'codice', 'SEL-ANTE', 'nome', 'Selettore di chiusura ante', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-037', jsonb_build_object('cat', 'Porte e maniglioni', 'codice', 'GUA-REI', 'nome', 'Guarnizione termoespandente', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-038', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-MAN', 'nome', 'Manometro per estintore', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-039', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-SPI', 'nome', 'Spina di sicurezza con sigillo', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-040', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-CART', 'nome', 'Cartellino di manutenzione', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-041', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-VAL', 'nome', 'Valvola per estintore', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-042', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-TUB', 'nome', 'Tubo erogatore per estintore', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-043', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-SUP', 'nome', 'Supporto a muro per estintore', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-044', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-PIA', 'nome', 'Piantana porta estintore', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-045', jsonb_build_object('cat', 'Ricambi e componenti', 'codice', 'RIC-CAS', 'nome', 'Cassetta per estintore', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-046', jsonb_build_object('cat', 'Agenti estinguenti', 'codice', 'AG-POL', 'nome', 'Polvere estinguente ABC', 'um', 'kg', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-047', jsonb_build_object('cat', 'Agenti estinguenti', 'codice', 'AG-CO2', 'nome', 'Anidride carbonica (CO₂)', 'um', 'kg', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-048', jsonb_build_object('cat', 'Agenti estinguenti', 'codice', 'AG-SCH', 'nome', 'Schiumogeno AFFF', 'um', 'l', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-049', jsonb_build_object('cat', 'Agenti estinguenti', 'codice', 'AG-N2', 'nome', 'Azoto per pressurizzazione', 'um', 'l', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-050', jsonb_build_object('cat', 'Segnaletica', 'codice', 'SEG-EST', 'nome', 'Cartello estintore', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-051', jsonb_build_object('cat', 'Segnaletica', 'codice', 'SEG-IDR', 'nome', 'Cartello idrante', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-052', jsonb_build_object('cat', 'Segnaletica', 'codice', 'SEG-NAS', 'nome', 'Cartello naspo', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-053', jsonb_build_object('cat', 'Segnaletica', 'codice', 'SEG-USC', 'nome', 'Cartello uscita di emergenza', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-054', jsonb_build_object('cat', 'Segnaletica', 'codice', 'SEG-PUL', 'nome', 'Cartello pulsante di allarme', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD'))),
  ('base-055', jsonb_build_object('cat', 'Segnaletica', 'codice', 'SEG-PS', 'nome', 'Cartello primo soccorso', 'um', 'pz', 'creato', to_char(current_date, 'YYYY-MM-DD')))
on conflict (id) do nothing;

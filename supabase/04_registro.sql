-- Sicurtech · Registro antincendio in PDF
-- Archivio privato "registri":
--   registri/_modello/registro.docx   modello Word (lo carica l'ufficio da Impostazioni)
--   registri/<id cliente>/registro.pdf e registro.docx   registro aggiornato di ogni cliente
-- Ufficio e tecnici leggono e scrivono tutto; il cliente legge solo la propria cartella.

insert into storage.buckets (id, name, public)
values ('registri', 'registri', false)
on conflict (id) do nothing;

drop policy if exists registri_staff on storage.objects;
create policy registri_staff on storage.objects for all to authenticated
  using (bucket_id = 'registri' and public.is_staff())
  with check (bucket_id = 'registri' and public.is_staff());

drop policy if exists registri_cliente on storage.objects;
create policy registri_cliente on storage.objects for select to authenticated
  using (bucket_id = 'registri' and (storage.foldername(name))[1] = public.mio_cliente()::text);

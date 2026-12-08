-- ============================================================
-- Primo amministratore (ufficio)
-- 1. In Supabase: Authentication → Users → "Add user" → "Create new user",
--    inserisci la tua email e una password, spunta "Auto Confirm User".
-- 2. Sostituisci l'email qui sotto con la tua ed esegui questo file nell'editor SQL.
-- ============================================================
insert into public.profili (id, email, nome, ruolo)
select id, email, 'Alberto Bruno', 'admin' from auth.users where email = 'METTI-QUI-LA-TUA-EMAIL'
on conflict (id) do update set ruolo = 'admin';

-- Controllo: deve comparire una riga con ruolo = admin
select email, nome, ruolo from public.profili where ruolo = 'admin';

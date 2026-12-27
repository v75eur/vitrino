create extension if not exists pg_cron;
create or replace function lever_suspensions() returns void
language sql security definer set search_path = public as $$
  with l as (
    update vendeurs set statut = 'approuve', date_suspension = null, date_fin_suspension = null, motif_suspension = null
    where statut = 'suspendu' and date_fin_suspension <= now() and not coalesce(bloque, false)
    returning id
  )
  update boutiques set valide = true where vendeur_id in (select id from l) and not coalesce(bloque, false);
$$;
revoke execute on function lever_suspensions() from public, anon, authenticated;
select lever_suspensions();
select cron.schedule('lever-suspensions', '*/15 * * * *', 'select public.lever_suspensions()');

alter table produits add column if not exists ancien_prix integer;
alter table boutiques add column if not exists verifie boolean not null default false;
alter table boutiques add column if not exists en_avant_jusqua timestamptz;
create or replace function protege_plus() returns trigger language plpgsql as $$
begin
  if auth.role() in ('anon','authenticated') and not is_admin() then
    if tg_op = 'INSERT' then new.verifie := false; new.en_avant_jusqua := null;
    else new.verifie := old.verifie; new.en_avant_jusqua := old.en_avant_jusqua; end if;
  end if;
  return new;
end $$;
drop trigger if exists protege_plus on boutiques;
create trigger protege_plus before insert or update on boutiques for each row execute function protege_plus();
create or replace function top_produits() returns table(nom text, clics bigint)
language sql stable security definer set search_path = public as $$
  select p.nom::text, count(*) from evenements e
  join produits p on p.id::text = e.details::text
  join boutiques b on b.id = p.boutique_id
  where b.vendeur_id = auth.uid() and e.type = 'clic'
  group by p.id, p.nom order by 2 desc limit 5
$$;

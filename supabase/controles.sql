create table if not exists numeros_bannis (numero text primary key, cree_le timestamptz default now());
alter table numeros_bannis enable row level security;
drop policy if exists admin_tout on numeros_bannis;
create policy admin_tout on numeros_bannis for all using (is_admin()) with check (is_admin());

create or replace function numero_banni(n text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from numeros_bannis where numero = n)
$$;

create or replace function controle_inscription() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_admin() then return new; end if;
  if exists(select 1 from config where cle = 'inscription' and (valeur::jsonb->>'ouverte') = 'false') then
    raise exception 'Les inscriptions sont fermées';
  end if;
  if numero_banni(new.numero) then raise exception 'Numéro non autorisé'; end if;
  return new;
end $$;
drop trigger if exists controle_inscription on vendeurs;
create trigger controle_inscription before insert on vendeurs
  for each row execute function controle_inscription();

alter table vendeurs alter column selfie_url drop not null, alter column cni_url drop not null;
alter table boutiques alter column photo_url drop not null, alter column latitude drop not null, alter column longitude drop not null;

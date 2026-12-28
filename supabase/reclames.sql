create table if not exists reclames (
  id bigint generated always as identity primary key,
  type text not null check (type in ('bandeau','banniere','sponsor','vedette')),
  texte text, lien text, image_url text,
  actif boolean not null default true,
  fin timestamptz not null,
  cree_le timestamptz not null default now()
);
alter table reclames enable row level security;
drop policy if exists lire on reclames;
create policy lire on reclames for select using (actif and fin > now());
drop policy if exists admin_tout on reclames;
create policy admin_tout on reclames for all using (is_admin()) with check (is_admin());

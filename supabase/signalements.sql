create table if not exists signalements (
  id bigint generated always as identity primary key,
  boutique_id uuid not null references boutiques(id) on delete cascade,
  motif text not null check (char_length(motif) between 5 and 500),
  traite boolean not null default false,
  cree_le timestamptz not null default now()
);
alter table signalements enable row level security;
drop policy if exists signaler on signalements;
create policy signaler on signalements for insert with check (traite = false);
drop policy if exists admin_tout on signalements;
create policy admin_tout on signalements for all using (is_admin()) with check (is_admin());

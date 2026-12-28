-- ========== SYSTÈME DE SONDAGES ==========

create table if not exists sondages (
  id bigint generated always as identity primary key,
  question text not null,
  cible text not null check (cible in ('vendeurs','visiteurs','boutique')),
  boutique_id uuid references boutiques(id) on delete cascade,
  actif boolean not null default true,
  fin timestamptz,
  cree_le timestamptz not null default now()
);

create table if not exists sondage_choix (
  id bigint generated always as identity primary key,
  sondage_id bigint not null references sondages(id) on delete cascade,
  texte text not null,
  ordre int not null default 0
);

create table if not exists sondage_votes (
  id bigint generated always as identity primary key,
  sondage_id bigint not null references sondages(id) on delete cascade,
  choix_id bigint not null references sondage_choix(id) on delete cascade,
  votant_id text not null,
  votant_nom text,
  cree_le timestamptz not null default now(),
  unique (sondage_id, votant_id)
);

create index if not exists idx_sondages_actif on sondages(actif, cible);
create index if not exists idx_choix_sondage on sondage_choix(sondage_id);
create index if not exists idx_votes_sondage on sondage_votes(sondage_id);

alter table sondages enable row level security;
alter table sondage_choix enable row level security;
alter table sondage_votes enable row level security;

drop policy if exists "sondages_lire" on sondages;
create policy "sondages_lire" on sondages for select
  using (actif and (fin is null or fin > now()));

drop policy if exists "choix_lire" on sondage_choix;
create policy "choix_lire" on sondage_choix for select using (true);

drop policy if exists "votes_creer" on sondage_votes;
create policy "votes_creer" on sondage_votes for insert with check (true);

drop policy if exists "votes_lire" on sondage_votes;
create policy "votes_lire" on sondage_votes for select using (true);

drop policy if exists "sondages_admin" on sondages;
create policy "sondages_admin" on sondages for all
  using (is_admin()) with check (is_admin());

drop policy if exists "choix_admin" on sondage_choix;
create policy "choix_admin" on sondage_choix for all
  using (is_admin()) with check (is_admin());

drop policy if exists "votes_admin" on sondage_votes;
create policy "votes_admin" on sondage_votes for all
  using (is_admin()) with check (is_admin());

-- Résultats agrégés (pas de fuite des votants)
create or replace function resultats_sondage(s bigint)
returns table (choix_id bigint, texte text, nb bigint)
language sql stable security definer set search_path = public as $$
  select c.id, c.texte, coalesce(count(v.id), 0)::bigint
  from sondage_choix c
  left join sondage_votes v on v.choix_id = c.id
  where c.sondage_id = s
  group by c.id, c.texte, c.ordre
  order by c.ordre;
$$;

-- Liste des votants (admin uniquement)
create or replace function votants_sondage(s bigint)
returns table (votant_id text, votant_nom text, texte text, cree_le timestamptz)
language sql stable security definer set search_path = public as $$
  select v.votant_id, v.votant_nom, c.texte, v.cree_le
  from sondage_votes v
  join sondage_choix c on c.id = v.choix_id
  where v.sondage_id = s
  order by v.cree_le desc;
$$;

grant execute on function resultats_sondage(bigint) to anon, authenticated;
grant execute on function votants_sondage(bigint) to authenticated;

-- ========== TABLES LINKSH@P ==========

create table if not exists vendeurs (
  id uuid primary key,
  email text unique not null,
  nom text not null,
  numero text not null unique,
  selfie_url text,
  cni_url text,
  impots_url text,
  statut text default 'en_attente' check (statut in ('en_attente','approuve','refuse','suspendu')),
  cree_le timestamptz default now(),
  derniere_connexion timestamptz
);

create table if not exists boutiques (
  id uuid primary key default gen_random_uuid(),
  vendeur_id uuid references vendeurs(id) on delete cascade,
  nom text not null,
  slug text unique not null,
  categorie text,
  description text,
  photo_url text,
  latitude double precision,
  longitude double precision,
  whatsapp text,
  theme text default 'clair',
  valide boolean default false,
  cree_le timestamptz default now()
);

create table if not exists produits (
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid references boutiques(id) on delete cascade,
  nom text not null,
  prix integer not null check (prix >= 0),
  description text,
  photo_url text,
  video_url text,
  etiquette text,
  cree_le timestamptz default now()
);

create table if not exists evenements (
  id bigint generated always as identity primary key,
  boutique_id uuid references boutiques(id) on delete cascade,
  type text check (type in ('visite','clic')),
  cree_le timestamptz default now()
);

create table if not exists logs_admin (
  id bigint generated always as identity primary key,
  action text not null,
  cible_id uuid,
  details text,
  cree_le timestamptz default now()
);

-- ========== INDEX POUR LA PERFORMANCE ==========
create index if not exists idx_vendeurs_statut on vendeurs(statut);
create index if not exists idx_boutiques_vendeur on boutiques(vendeur_id);
create index if not exists idx_produits_boutique on produits(boutique_id);
create index if not exists idx_evenements_boutique on evenements(boutique_id);
create index if not exists idx_evenements_type on evenements(type);

-- ========== BUCKETS DE STOCKAGE ==========
insert into storage.buckets (id, name, public) values
  ('photos', 'photos', true),
  ('selfies', 'selfies', false),
  ('cip', 'cip', false)
on conflict (id) do nothing;

-- ========== POLICIES STORAGE (accès public aux photos, privé aux selfies/CIP) ==========
drop policy if exists "photos_publiques" on storage.objects;
create policy "photos_publiques" on storage.objects for all
  using (bucket_id = 'photos') with check (bucket_id = 'photos');

drop policy if exists "selfies_prives" on storage.objects;
create policy "selfies_prives" on storage.objects for all
  using (bucket_id = 'selfies' and auth.role() = 'authenticated') 
  with check (bucket_id = 'selfies' and auth.role() = 'authenticated');

drop policy if exists "cip_prives" on storage.objects;
create policy "cip_prives" on storage.objects for all
  using (bucket_id = 'cip' and auth.role() = 'authenticated') 
  with check (bucket_id = 'cip' and auth.role() = 'authenticated');

-- ========== RLS (Row Level Security) ==========
alter table vendeurs enable row level security;
alter table boutiques enable row level security;
alter table produits enable row level security;
alter table evenements enable row level security;
alter table logs_admin enable row level security;

-- Policies vendeurs
drop policy if exists "vendeurs_self" on vendeurs;
create policy "vendeurs_self" on vendeurs for all
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "vendeurs_admin" on vendeurs;
create policy "vendeurs_admin" on vendeurs for all
  using (auth.role() = 'authenticated');

-- Policies boutiques
drop policy if exists "boutiques_public" on boutiques;
create policy "boutiques_public" on boutiques for select using (true);

drop policy if exists "boutiques_vendeur" on boutiques;
create policy "boutiques_vendeur" on boutiques for all
  using (auth.uid() = vendeur_id) with check (auth.uid() = vendeur_id);

-- Policies produits
drop policy if exists "produits_public" on produits;
create policy "produits_public" on produits for select using (true);

drop policy if exists "produits_vendeur" on produits;
create policy "produits_vendeur" on produits for all
  using (exists (select 1 from boutiques where id = produits.boutique_id and vendeur_id = auth.uid()))
  with check (exists (select 1 from boutiques where id = produits.boutique_id and vendeur_id = auth.uid()));

-- Policies evenements
drop policy if exists "evenements_insert_public" on evenements;
create policy "evenements_insert_public" on evenements for insert with check (true);

drop policy if exists "evenements_select_vendeur" on evenements;
create policy "evenements_select_vendeur" on evenements for select
  using (exists (select 1 from boutiques where id = evenements.boutique_id and vendeur_id = auth.uid()));

-- Policies logs_admin
drop policy if exists "logs_admin_all" on logs_admin;
create policy "logs_admin_all" on logs_admin for all using (auth.role() = 'authenticated');

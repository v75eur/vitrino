-- Tables Liensh@p
create table if not exists vendeurs (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  nom text not null,
  numero text not null unique,
  mot_de_passe_hash text,
  selfie_url text,
  cni_url text,
  impots_url text,
  statut text default 'en_attente' check (statut in ('en_attente','approuve','refuse')),
  cree_le timestamptz default now()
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
  prix integer not null,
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

create table if not exists v_boutiques(
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null unique references auth.users on delete cascade,
  slug text not null unique, nom text not null, lieu text not null,
  whatsapp text not null, theme text not null default 'clair',
  cree_le timestamptz not null default now());
create table if not exists v_abonnements(
  boutique_id uuid primary key references v_boutiques on delete cascade,
  valide boolean not null default false,
  date_fin date not null default current_date + 30);
create table if not exists v_produits(
  id uuid primary key default gen_random_uuid(),
  boutique_id uuid not null references v_boutiques on delete cascade,
  nom text not null, prix integer not null check (prix >= 0),
  description text, photo text, video text, etiquette text,
  cree_le timestamptz not null default now());
create table if not exists v_evenements(
  id bigint generated always as identity primary key,
  boutique_id uuid not null references v_boutiques on delete cascade,
  type text not null check (type in ('visite','clic')),
  cree_le timestamptz not null default now());

create or replace function v_visible(b uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from v_abonnements where boutique_id=b and valide and date_fin>=current_date) $$;
create or replace function v_mienne(b uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from v_boutiques where id=b and proprietaire=auth.uid()) $$;
create or replace function v_nouvelle() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into v_abonnements(boutique_id) values(new.id); return new; end $$;
create or replace function v_limite() returns trigger language plpgsql as
$$ begin
  if (select count(*) from v_produits where boutique_id=new.boutique_id) >= 6 then raise exception '6 produits au maximum'; end if;
  return new;
end $$;
drop trigger if exists v_t_nouvelle on v_boutiques;
create trigger v_t_nouvelle after insert on v_boutiques for each row execute function v_nouvelle();
drop trigger if exists v_t_limite on v_produits;
create trigger v_t_limite before insert on v_produits for each row execute function v_limite();

alter table v_boutiques enable row level security;
alter table v_abonnements enable row level security;
alter table v_produits enable row level security;
alter table v_evenements enable row level security;

grant select on v_boutiques, v_produits to anon;
grant select, insert, update, delete on v_boutiques, v_produits to authenticated;
grant select on v_abonnements, v_evenements to authenticated;
grant insert on v_evenements to anon, authenticated;

drop policy if exists lire on v_boutiques;
create policy lire on v_boutiques for select using (proprietaire=auth.uid() or v_visible(id));
drop policy if exists creer on v_boutiques;
create policy creer on v_boutiques for insert to authenticated with check (proprietaire=auth.uid());
drop policy if exists changer on v_boutiques;
create policy changer on v_boutiques for update to authenticated using (proprietaire=auth.uid()) with check (proprietaire=auth.uid());
drop policy if exists lire on v_abonnements;
create policy lire on v_abonnements for select to authenticated using (v_mienne(boutique_id));
drop policy if exists lire on v_produits;
create policy lire on v_produits for select using (v_visible(boutique_id) or v_mienne(boutique_id));
drop policy if exists gerer on v_produits;
create policy gerer on v_produits for all to authenticated using (v_mienne(boutique_id)) with check (v_mienne(boutique_id));
drop policy if exists noter on v_evenements;
create policy noter on v_evenements for insert with check (v_visible(boutique_id));
drop policy if exists lire on v_evenements;
create policy lire on v_evenements for select to authenticated using (v_mienne(boutique_id));

insert into storage.buckets(id,name,public) values('photos','photos',true) on conflict do nothing;
drop policy if exists v_photos on storage.objects;
create policy v_photos on storage.objects for all to authenticated
using (bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);

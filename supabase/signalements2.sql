alter table signalements
  add column if not exists prenom text not null default '',
  add column if not exists nom text not null default '',
  add column if not exists numero text not null default '';
drop policy if exists signaler on signalements;
create policy signaler on signalements for insert with check (
  traite = false
  and char_length(trim(prenom)) >= 2
  and char_length(trim(nom)) >= 2
  and numero ~ '^01[0-9]{8}$'
  and char_length(trim(motif)) >= 20
);

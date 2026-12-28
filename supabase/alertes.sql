alter table vendeurs add column if not exists bloque boolean default false;
alter table vendeurs drop constraint if exists vendeurs_statut_check;
alter table vendeurs add constraint vendeurs_statut_check check (statut in ('en_attente','approuve','refuse','suspendu','bloque'));
alter table evenements add column if not exists details text;
create or replace function notif_signalement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(url := 'https://ntfy.sh/', body := jsonb_build_object(
    'topic','__T__','title','Linksh@p : SIGNALEMENT','priority',5,'message',
    concat_ws(E'\n','Boutique : '||(select nom from boutiques where id=new.boutique_id),
      'Motif : '||new.motif,'Par : '||new.prenom||' '||new.nom,'Numéro : '||new.numero)));
  return new;
exception when others then return new;
end $$;
drop trigger if exists notif_signalement on signalements;
create trigger notif_signalement after insert on signalements for each row execute function notif_signalement();

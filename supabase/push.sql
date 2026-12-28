create table if not exists push_subs (endpoint text primary key, user_id uuid not null references auth.users on delete cascade, sub jsonb not null);
alter table push_subs enable row level security;
create or replace function enregistrer_push(s jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from vendeurs where id = auth.uid()) and not is_admin() then raise exception 'Réservé aux vendeurs'; end if;
  insert into push_subs values (s->>'endpoint', auth.uid(), s) on conflict (endpoint) do update set user_id = excluded.user_id, sub = excluded.sub;
end $$;

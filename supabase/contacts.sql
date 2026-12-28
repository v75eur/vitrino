alter table boutiques add column if not exists facebook text, add column if not exists telegram text, add column if not exists instagram text, add column if not exists tiktok text, add column if not exists telephone text;
create table if not exists contacts_site (id int primary key default 1 check (id = 1), facebook text, telegram text, instagram text, tiktok text, telephone text);
alter table contacts_site enable row level security;
drop policy if exists lire on contacts_site;
create policy lire on contacts_site for select using (true);
drop policy if exists admin_tout on contacts_site;
create policy admin_tout on contacts_site for all using (is_admin()) with check (is_admin());

begin;
set local lock_timeout = '3s';
alter table public.profiles add column username text check(username ~ '^[a-z0-9_]{3,30}$') unique, add column bio text;
alter table public.shots alter column grind drop not null,
  add column grind_text text,
  add column equipment_snapshot jsonb not null default '[]' check(jsonb_typeof(equipment_snapshot)='array');
create table public.user_equipment (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check(type in ('Machine','Grinder','Accessory')),
  environment text not null check(environment in ('Home','Commercial')),
  brand text not null check(trim(brand)<>''),
  model text not null check(trim(model)<>''),
  nickname text, is_primary boolean not null default false
);
create index equipment_owner on public.user_equipment(user_id);
create unique index equipment_primary on public.user_equipment(user_id,type) where is_primary;
create table public.equipment_catalog (
  environment text not null, type text not null, brand text not null, model text not null,
  primary key(environment,type,brand,model)
);
alter table public.user_equipment enable row level security;
alter table public.equipment_catalog enable row level security;
revoke all on public.user_equipment,public.equipment_catalog from public, anon, authenticated;
grant select,insert,delete on public.user_equipment to authenticated;
create policy equipment_owner_only on public.user_equipment for all to authenticated
  using (user_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false') with check (user_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false');
grant select on public.equipment_catalog to anon,authenticated;
create policy read_models on public.equipment_catalog for select to anon,authenticated using(true);
insert into public.equipment_catalog(environment,type,brand,model) values
('Home','Machine','La Marzocco','Linea Mini'),
('Commercial','Machine','La Marzocco','Linea Classic S'),
('Home','Grinder','Baratza','Encore ESP'),
('Home','Grinder','Eureka','Mignon Specialità'),
('Commercial','Grinder','Mahlkönig','E65W GbS'),
('Commercial','Grinder','Mahlkönig','E65S'),
('Home','Accessory','Weber Workshops','Blind Shaker'),
('Commercial','Accessory','PUQ','Press Pro Stand-Alone');
commit;

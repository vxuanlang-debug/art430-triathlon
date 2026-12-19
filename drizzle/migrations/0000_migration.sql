create type public.app_role as enum ('admin', 'athlete');
create type public.member_status as enum ('pending', 'approved', 'locked');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  athlete_id text,
  status public.member_status not null default 'pending',
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Own profile readable" on public.profiles for select to authenticated using (id = auth.uid());
create policy "Admins read all profiles" on public.profiles for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Own profile editable" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Admins edit profiles" on public.profiles for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create policy "Own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid());
create policy "Admins read roles" on public.user_roles for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins grant roles" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins revoke roles" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(), 'admin') and user_id <> auth.uid());

-- Members may only change their display name; status and athlete link are admin-only.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    if new.status is distinct from old.status or new.athlete_id is distinct from old.athlete_id or new.email is distinct from old.email then
      raise exception 'Only admins can change status or athlete link';
    end if;
  end if;
  return new;
end $$;
create trigger protect_profile_fields before update on public.profiles
for each row execute function public.protect_profile_fields();

-- New account: pending athlete. The very first account becomes the approved admin.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare first_user boolean;
begin
  select not exists (select 1 from public.user_roles where role = 'admin') into first_user;
  insert into public.profiles (id, email, display_name, status)
  values (new.id, coalesce(new.email, ''),
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1)),
          case when first_user then 'approved'::public.member_status else 'pending'::public.member_status end);
  insert into public.user_roles (user_id, role) values (new.id, 'athlete');
  if first_user then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
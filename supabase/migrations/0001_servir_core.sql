create table public.churches (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  invite_code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_by uuid not null default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.members (
  church_id uuid not null references public.churches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('leader','member')),
  name text,
  joined_at timestamptz not null default now(),
  primary key (church_id, user_id)
);
create index members_user_idx on public.members(user_id);

create table public.docs (
  church_id uuid not null references public.churches(id) on delete cascade,
  col text not null check (col in ('teams','people','events','msgs','songs','mood','log')),
  id text not null check (char_length(id) between 1 and 80),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (church_id, col, id)
);

create or replace function public.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.church_id = cid and m.user_id = (select auth.uid()));
$$;
create or replace function public.is_leader(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.church_id = cid and m.user_id = (select auth.uid()) and m.role = 'leader');
$$;

create or replace function public.touch_doc() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end; $$;
create trigger docs_touch before insert or update on public.docs for each row execute function public.touch_doc();

-- create a church: caller becomes leader
create or replace function public.create_church(p_name text, p_display text default null) returns public.churches
language plpgsql security definer set search_path = '' as $$
declare c public.churches;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.churches(name, created_by) values (trim(p_name), auth.uid()) returning * into c;
  insert into public.members(church_id, user_id, role, name) values (c.id, auth.uid(), 'leader', p_display);
  return c;
end; $$;

-- join with invite code
create or replace function public.join_church(p_code text, p_display text default null) returns public.churches
language plpgsql security definer set search_path = '' as $$
declare c public.churches;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into c from public.churches where invite_code = upper(trim(p_code));
  if c.id is null then raise exception 'Código de convite inválido'; end if;
  insert into public.members(church_id, user_id, role, name) values (c.id, auth.uid(), 'member', p_display)
  on conflict (church_id, user_id) do nothing;
  return c;
end; $$;

-- leader rotates invite code
create or replace function public.new_invite_code(cid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare code text;
begin
  if not public.is_leader(cid) then raise exception 'only leaders'; end if;
  code := upper(substr(md5(random()::text), 1, 6));
  update public.churches set invite_code = code where id = cid;
  return code;
end; $$;

revoke execute on function public.create_church(text,text), public.join_church(text,text), public.new_invite_code(uuid) from public, anon;
grant execute on function public.create_church(text,text), public.join_church(text,text), public.new_invite_code(uuid) to authenticated;
revoke execute on function public.is_member(uuid), public.is_leader(uuid) from public, anon;
grant execute on function public.is_member(uuid), public.is_leader(uuid) to authenticated;

alter table public.churches enable row level security;
alter table public.members enable row level security;
alter table public.docs enable row level security;

create policy churches_read on public.churches for select to authenticated using (public.is_member(id));
create policy churches_update on public.churches for update to authenticated using (public.is_leader(id)) with check (public.is_leader(id));

create policy members_read on public.members for select to authenticated using (public.is_member(church_id));
create policy members_update_leader on public.members for update to authenticated using (public.is_leader(church_id)) with check (public.is_leader(church_id));
create policy members_update_self on public.members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and role = (select m.role from public.members m where m.church_id = members.church_id and m.user_id = (select auth.uid())));
create policy members_delete on public.members for delete to authenticated using (user_id = (select auth.uid()) or public.is_leader(church_id));

create policy docs_read on public.docs for select to authenticated using (public.is_member(church_id));
create policy docs_insert on public.docs for insert to authenticated with check (public.is_member(church_id));
create policy docs_update on public.docs for update to authenticated using (public.is_member(church_id)) with check (public.is_member(church_id));
create policy docs_delete on public.docs for delete to authenticated using (public.is_member(church_id) and (col not in ('teams','people') or public.is_leader(church_id)));

alter publication supabase_realtime add table public.docs;
alter publication supabase_realtime add table public.members;

-- covers bucket: public read, members of the church (first folder) write
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 2097152, array['image/jpeg','image/png','image/webp']);
create policy covers_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy covers_delete on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and public.is_member(((storage.foldername(name))[1])::uuid));

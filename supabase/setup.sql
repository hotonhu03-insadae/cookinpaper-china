-- Cook In Paper 관리자 페이지: Supabase > SQL Editor 에 전체를 붙여 넣고 Run.
-- 여러 번 실행해도 안전합니다.

-- 1) 관리자 목록 -------------------------------------------------------------
create table if not exists public.admins(
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
drop policy if exists "own row" on public.admins;
create policy "own row" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- 2) 홈페이지 내용 (한 줄에 전체 저장) ---------------------------------------
create table if not exists public.site_content(
  id text primary key check (id = 'main'),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 1000000),
  updated_at timestamptz not null default now()
);
insert into public.site_content(id) values ('main') on conflict do nothing;
alter table public.site_content enable row level security;
drop policy if exists "public read" on public.site_content;
create policy "public read" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "admin update" on public.site_content;
create policy "admin update" on public.site_content for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

create or replace function public.touch_site_content() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
drop trigger if exists touch on public.site_content;
create trigger touch before update on public.site_content
  for each row execute function public.touch_site_content();

-- 3) 문의 --------------------------------------------------------------------
create table if not exists public.inquiries(
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 100),
  company text not null default '' check (char_length(company) <= 150),
  phone text not null default '' check (char_length(phone) <= 50),
  email text not null check (char_length(email) between 3 and 200),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 1 and 5000),
  lang text not null default 'zh' check (lang in ('zh','en')),
  status text not null default 'new' check (status in ('new','doing','done')),
  memo text not null default '' check (char_length(memo) <= 5000)
);
create index if not exists inquiries_created on public.inquiries(created_at desc);
alter table public.inquiries enable row level security;
drop policy if exists "anyone can send" on public.inquiries;
create policy "anyone can send" on public.inquiries for insert to anon
  with check (status = 'new' and memo = '');
drop policy if exists "admin read" on public.inquiries;
create policy "admin read" on public.inquiries for select to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
drop policy if exists "admin edit" on public.inquiries;
create policy "admin edit" on public.inquiries for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
drop policy if exists "admin delete" on public.inquiries;
create policy "admin delete" on public.inquiries for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

-- 3-2) 사진·영상 저장소 (보기는 누구나, 올리기·삭제는 관리자만) --------------
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "media admin read" on storage.objects;
create policy "media admin read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
drop policy if exists "media admin upload" on storage.objects;
create policy "media admin upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

-- 4) 권한: 필요한 것만 연다 ---------------------------------------------------
revoke all on public.admins, public.site_content, public.inquiries from anon, authenticated;
grant select on public.admins to authenticated;
grant select on public.site_content to anon, authenticated;
grant update (data) on public.site_content to authenticated;
grant insert (name, company, phone, email, subject, message, lang) on public.inquiries to anon;
grant select, delete on public.inquiries to authenticated;
grant update (status, memo) on public.inquiries to authenticated;

-- 5) 관리자 지정: Authentication > Users 에 있는 계정을 관리자로 등록한다.
--    아래 줄 맨 앞의 -- 를 지우고 이메일을 바꾼 뒤 실행하세요.
-- insert into public.admins select id from auth.users where email = 'admin@example.com' on conflict do nothing;

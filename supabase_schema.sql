-- ============================================================
-- ASNAF GUARDIAN — Supabase Schema (Auth Profiles + Storage)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Tabel profiles (terhubung ke auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  username text unique not null,
  bidang text not null default '',
  role text not null default 'surveyor'
    check (role in ('superadmin', 'surveyor', 'admin1', 'admin2', 'kasir', 'keuangan', 'pimpinan')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index untuk lookup cepat
create index if not exists idx_profiles_username on public.profiles (lower(username));
create index if not exists idx_profiles_role on public.profiles (role);

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Auto-buat profile saat user baru dibuat di Supabase Auth
-- Cara isi metadata saat create user: { "username": "surveyor1", "bidang": "pendistribusian", "role": "surveyor" }
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_bidang text;
  v_role text;
begin
  v_username := coalesce(
    nullif(trim(new.raw_user_meta_data->>'username'), ''),
    split_part(new.email, '@', 1)
  );
  v_bidang := coalesce(nullif(trim(new.raw_user_meta_data->>'bidang'), ''), 'umum');
  v_role := lower(coalesce(nullif(trim(new.raw_user_meta_data->>'role'), ''), 'surveyor'));

  if v_role not in ('superadmin', 'surveyor', 'admin1', 'admin2', 'kasir', 'keuangan', 'pimpinan') then
    v_role := 'surveyor';
  end if;

  insert into public.profiles (id, email, username, bidang, role, is_active)
  values (new.id, new.email, v_username, v_bidang, v_role, true)
  on conflict (id) do update set
    email = excluded.email,
    username = excluded.username,
    bidang = excluded.bidang,
    role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 2. Row Level Security (RLS) untuk tabel profiles
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

-- Service role (dipakai backend Google Apps Script) otomatis bypass RLS,
-- namun tetap perlu hak akses (GRANT) eksplisit pada schema & tabel:
grant usage on schema public to service_role, authenticated;
grant all on table public.profiles to service_role;
grant select on table public.profiles to authenticated;

-- 3. Storage Bucket (PRIVATE) untuk foto dokumentasi, tanda tangan, PDF Survey/SPB, dan Excel DPP/SK/SPB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'asnaf-files',
  'asnaf-files',
  false,
  10485760, -- 10 MB per file
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

-- Storage policies: hanya service_role (backend GAS) yang mengakses langsung;
-- klien membaca file melalui Signed URL sementara yang diterbitkan backend.

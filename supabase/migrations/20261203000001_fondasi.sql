-- Tahap 1: profil, rekening, kategori. Dijalankan satu kali.
begin;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  base_currency text not null default 'IDR' check (base_currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  kind text not null check (kind in ('bank', 'cash', 'ewallet')),
  currency text not null default 'IDR' check (currency ~ '^[A-Z]{3}$'),
  opening_balance numeric(20, 2) not null default 0
    check (opening_balance between -10000000000000 and 10000000000000),
  opening_date date not null default ((now() at time zone 'Asia/Jakarta')::date),
  created_at timestamptz not null default now(),
  -- Dipakai foreign key gabungan agar relasi selalu memeriksa pemilik.
  unique (user_id, id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  kind text not null check (kind in ('income', 'expense')),
  parent_id uuid,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, kind, id),
  unique (user_id, kind, name),
  check (parent_id is null or parent_id <> id),
  -- Induk harus milik pengguna yang sama dan berjenis sama.
  foreign key (user_id, kind, parent_id)
    references public.categories (user_id, kind, id) on delete set null (parent_id)
);
create index categories_parent_idx on public.categories (user_id, kind, parent_id);

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;

revoke all on public.profiles, public.accounts, public.categories from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, base_currency, timezone) on public.profiles to authenticated;
grant select, insert, update, delete on public.accounts, public.categories to authenticated;

create policy "profil sendiri: baca" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "profil sendiri: ubah" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "rekening sendiri" on public.accounts
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "kategori sendiri" on public.categories
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.seed_user(target uuid, name text) returns void
language sql security definer set search_path = '' as $$
  insert into public.profiles (user_id, display_name)
  values (target, left(coalesce(name, ''), 80)) on conflict do nothing;

  insert into public.categories (user_id, kind, name)
  select target, v.kind, v.label from (values
    ('income', 'Gaji'), ('income', 'Bonus & THR'), ('income', 'Usaha'),
    ('income', 'Dividen & Bunga'), ('income', 'Lainnya'),
    ('expense', 'Makan & Minum'), ('expense', 'Belanja Harian'),
    ('expense', 'Transportasi'), ('expense', 'Tempat Tinggal'),
    ('expense', 'Listrik, Air & Internet'), ('expense', 'Kesehatan'),
    ('expense', 'Pendidikan'), ('expense', 'Keluarga'), ('expense', 'Hiburan'),
    ('expense', 'Zakat & Donasi'), ('expense', 'Pajak'),
    ('expense', 'Bunga & Biaya Bank'), ('expense', 'Lainnya')
  ) as v (kind, label) on conflict do nothing;
$$;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.seed_user(new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;
revoke all on function private.seed_user(uuid, text), private.handle_new_user()
  from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Akun yang dibuat sebelum migrasi ini.
select private.seed_user(id, raw_user_meta_data ->> 'display_name') from auth.users;

commit;

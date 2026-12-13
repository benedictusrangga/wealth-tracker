-- MVP: transaksi, impor, aset, utang, tujuan. Jalankan satu kali, setelah 20261203000001.
begin;

-- Kartu kredit dicatat sebagai rekening; saldo negatif berarti utang.
alter table public.accounts drop constraint accounts_kind_check;
alter table public.accounts add constraint accounts_kind_check
  check (kind in ('bank', 'cash', 'ewallet', 'credit_card'));
-- Mata uang terkunci begitu rekening dipakai (lihat foreign key di bawah).
alter table public.accounts add unique (user_id, id, currency);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  filename text not null check (char_length(filename) between 1 and 200),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  account_id uuid not null,
  currency text not null,
  amount numeric(20, 2) not null check (amount > 0 and amount <= 10000000000000),
  category_id uuid,
  to_account_id uuid,
  to_currency text,
  to_amount numeric(20, 2) check (to_amount > 0 and to_amount <= 10000000000000),
  occurred_on date not null,
  note text not null default '' check (char_length(note) <= 200),
  import_batch_id uuid,
  fingerprint text check (char_length(fingerprint) <= 64),
  created_at timestamptz not null default now(),
  unique (user_id, fingerprint),
  foreign key (user_id, account_id, currency) references public.accounts (user_id, id, currency),
  foreign key (user_id, to_account_id, to_currency) references public.accounts (user_id, id, currency),
  -- Kategori harus milik pengguna yang sama dan sejenis.
  foreign key (user_id, kind, category_id) references public.categories (user_id, kind, id),
  foreign key (user_id, import_batch_id)
    references public.import_batches (user_id, id) on delete cascade,
  check (
    (kind = 'transfer' and category_id is null and to_account_id is not null
      and to_currency is not null and to_amount is not null and to_account_id <> account_id)
    or (kind <> 'transfer' and to_account_id is null and to_currency is null and to_amount is null)
  )
);
create index transactions_date_idx on public.transactions (user_id, occurred_on desc);
create index transactions_account_idx on public.transactions (user_id, account_id);
create index transactions_to_idx on public.transactions (user_id, to_account_id);
create index transactions_category_idx on public.transactions (user_id, kind, category_id);
create index transactions_batch_idx on public.transactions (user_id, import_batch_id);

create table public.holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asset_class text not null check (asset_class in ('forex', 'stock_global', 'stock_id', 'crypto', 'gold')),
  symbol text not null check (symbol ~ '^[A-Z0-9.=^-]{1,15}$'),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  price_mode text not null default 'auto' check (price_mode in ('auto', 'manual')),
  last_price numeric(24, 8) check (last_price >= 0),
  last_price_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, id, currency),
  unique (user_id, asset_class, symbol, currency)
);

create table public.asset_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  holding_id uuid not null,
  side text not null check (side in ('buy', 'sell')),
  quantity numeric(28, 10) not null check (quantity > 0),
  price numeric(24, 8) not null check (price >= 0),
  fee numeric(20, 2) not null default 0 check (fee >= 0),
  currency text not null,
  account_id uuid,
  occurred_on date not null,
  created_at timestamptz not null default now(),
  foreign key (user_id, holding_id, currency)
    references public.holdings (user_id, id, currency) on delete cascade,
  -- Rekening sumber dana harus bermata uang sama.
  foreign key (user_id, account_id, currency) references public.accounts (user_id, id, currency)
);
create index asset_transactions_holding_idx on public.asset_transactions (user_id, holding_id);
create index asset_transactions_account_idx on public.asset_transactions (user_id, account_id);

create table public.liabilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  kind text not null check (kind in ('kpr', 'vehicle', 'paylater', 'personal', 'other')),
  opening_principal numeric(20, 2) not null check (opening_principal > 0),
  annual_rate numeric(6, 3) not null default 0 check (annual_rate between 0 and 200),
  monthly_payment numeric(20, 2) not null check (monthly_payment > 0),
  due_day int not null check (due_day between 1 and 31),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.liability_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  liability_id uuid not null,
  account_id uuid,
  currency text not null default 'IDR' check (currency = 'IDR'),
  principal numeric(20, 2) not null check (principal >= 0),
  interest numeric(20, 2) not null default 0 check (interest >= 0),
  paid_on date not null,
  created_at timestamptz not null default now(),
  check (principal + interest > 0),
  foreign key (user_id, liability_id) references public.liabilities (user_id, id) on delete cascade,
  foreign key (user_id, account_id, currency) references public.accounts (user_id, id, currency)
);
create index liability_payments_idx on public.liability_payments (user_id, liability_id);
create index liability_payments_account_idx on public.liability_payments (user_id, account_id);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  kind text not null check (kind in ('house', 'car', 'wedding', 'education', 'retirement', 'other')),
  target_amount numeric(20, 2) not null check (target_amount > 0),
  target_date date not null,
  monthly_plan numeric(20, 2) not null default 0 check (monthly_plan >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.goal_allocations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null,
  account_id uuid,
  holding_id uuid,
  percent numeric(5, 2) not null check (percent > 0 and percent <= 100),
  created_at timestamptz not null default now(),
  check (num_nonnulls(account_id, holding_id) = 1),
  unique (goal_id, account_id),
  unique (goal_id, holding_id),
  foreign key (user_id, goal_id) references public.goals (user_id, id) on delete cascade,
  foreign key (user_id, account_id) references public.accounts (user_id, id) on delete cascade,
  foreign key (user_id, holding_id) references public.holdings (user_id, id) on delete cascade
);
create index goal_allocations_account_idx on public.goal_allocations (user_id, account_id);
create index goal_allocations_holding_idx on public.goal_allocations (user_id, holding_id);

-- Satu sumber dana tidak boleh dialokasikan lebih dari 100%.
create function private.check_allocation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.account_id is not null then
    perform 1 from public.accounts where user_id = new.user_id and id = new.account_id for update;
  else
    perform 1 from public.holdings where user_id = new.user_id and id = new.holding_id for update;
  end if;
  if (select coalesce(sum(percent), 0) from public.goal_allocations
      where user_id = new.user_id and id <> new.id
        and account_id is not distinct from new.account_id
        and holding_id is not distinct from new.holding_id) + new.percent > 100 then
    raise exception 'allocation_over_100' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_allocation() from public, anon, authenticated;
create trigger goal_allocations_limit before insert or update on public.goal_allocations
  for each row execute function private.check_allocation();

create table public.net_worth_snapshots (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  assets numeric(20, 2) not null,
  liabilities numeric(20, 2) not null,
  primary key (user_id, day)
);

do $$
declare t text;
begin
  foreach t in array array['import_batches', 'transactions', 'holdings', 'asset_transactions',
    'liabilities', 'liability_payments', 'goals', 'goal_allocations', 'net_worth_snapshots'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "milik sendiri" on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- security_invoker: view tetap tunduk pada RLS pemanggil.
create view public.account_balances with (security_invoker = true) as
select a.id, a.user_id, a.name, a.kind, a.currency, a.opening_balance, a.opening_date, a.created_at,
  round(a.opening_balance + coalesce((
    select sum(m.delta) from (
      select case when t.kind = 'income' then t.amount else -t.amount end as delta
      from public.transactions t
      where t.user_id = a.user_id and t.account_id = a.id and t.occurred_on >= a.opening_date
      union all
      select t.to_amount from public.transactions t
      where t.user_id = a.user_id and t.to_account_id = a.id and t.occurred_on >= a.opening_date
      union all
      select case when x.side = 'buy' then -(x.quantity * x.price + x.fee)
        else x.quantity * x.price - x.fee end
      from public.asset_transactions x
      where x.user_id = a.user_id and x.account_id = a.id and x.occurred_on >= a.opening_date
      union all
      select -(p.principal + p.interest) from public.liability_payments p
      where p.user_id = a.user_id and p.account_id = a.id and p.paid_on >= a.opening_date
    ) m), 0), 2) as balance
from public.accounts a;

create view public.monthly_cashflow with (security_invoker = true) as
select user_id, to_char(occurred_on, 'YYYY-MM') as month, kind, category_id, currency,
  sum(amount) as total
from public.transactions where kind <> 'transfer'
group by 1, 2, 3, 4, 5
union all
-- Hanya bunga cicilan yang menjadi pengeluaran; pokok mengurangi utang.
select user_id, to_char(paid_on, 'YYYY-MM'), 'loan_interest', null::uuid, currency, sum(interest)
from public.liability_payments where interest > 0
group by 1, 2, 5;

revoke all on public.account_balances, public.monthly_cashflow from anon, authenticated;
grant select on public.account_balances, public.monthly_cashflow to authenticated;

-- Impor atomik: semua baris baru masuk, atau tidak sama sekali. Duplikat dilewati.
create function public.import_transactions(p_account uuid, p_filename text, p_rows jsonb)
returns int language plpgsql security invoker set search_path = '' as $$
declare
  batch uuid;
  acc_currency text;
  inserted int;
begin
  if jsonb_array_length(p_rows) > 1000 then raise exception 'too_many_rows'; end if;
  select currency into acc_currency from public.accounts
    where id = p_account and user_id = (select auth.uid());
  if acc_currency is null then raise exception 'account_not_found'; end if;

  insert into public.import_batches (filename) values (p_filename) returning id into batch;
  insert into public.transactions
    (kind, account_id, currency, amount, category_id, occurred_on, note, import_batch_id, fingerprint)
  select r.kind, p_account, acc_currency, r.amount, r.category_id, r.occurred_on,
    coalesce(r.note, ''), batch, r.fingerprint
  from jsonb_to_recordset(p_rows) as r (kind text, amount numeric, category_id uuid,
    occurred_on date, note text, fingerprint text)
  on conflict (user_id, fingerprint) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then delete from public.import_batches where id = batch; end if;
  return inserted;
end;
$$;
revoke all on function public.import_transactions(uuid, text, jsonb) from public, anon;
grant execute on function public.import_transactions(uuid, text, jsonb) to authenticated;

commit;

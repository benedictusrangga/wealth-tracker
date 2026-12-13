-- Data contoh untuk pengguna "rangga". Jalankan sekali di SQL Editor Supabase.
do $$
declare
  u uuid;
  n int;
  today date := (now() at time zone 'Asia/Jakarta')::date;
  m0 date := date_trunc('month', today)::date;
  start_day date;
  m date;
  i int;
  bca uuid; cash uuid; gopay uuid; visa uuid; usd uuid;
  h uuid; loan uuid; goal uuid;
  assets numeric; debts numeric;
  r record;
begin
  select count(*) into n from auth.users a left join public.profiles p on p.user_id = a.id
    where p.display_name ilike 'rangga%' or a.email ilike 'rangga%';
  if n <> 1 then raise exception 'Ditemukan % pengguna rangga, seharusnya 1. Tidak ada yang diubah.', n; end if;
  select a.id into u from auth.users a left join public.profiles p on p.user_id = a.id
    where p.display_name ilike 'rangga%' or a.email ilike 'rangga%';
  if exists (select 1 from public.accounts where user_id = u)
    or exists (select 1 from public.holdings where user_id = u)
    or exists (select 1 from public.liabilities where user_id = u)
    or exists (select 1 from public.goals where user_id = u) then
    raise exception 'Akun ini sudah punya data. Tidak ada yang diubah.';
  end if;

  start_day := (m0 - interval '4 months')::date;
  bca := md5('dummy-bca' || u)::uuid;   cash := md5('dummy-cash' || u)::uuid;
  gopay := md5('dummy-gopay' || u)::uuid; visa := md5('dummy-visa' || u)::uuid;
  usd := md5('dummy-usd' || u)::uuid;   loan := md5('dummy-loan' || u)::uuid;

  insert into public.accounts (id, user_id, name, kind, currency, opening_balance, opening_date) values
    (bca, u, 'BCA (contoh)', 'bank', 'IDR', 45000000, start_day),
    (cash, u, 'Tunai (contoh)', 'cash', 'IDR', 2000000, start_day),
    (gopay, u, 'GoPay (contoh)', 'ewallet', 'IDR', 1000000, start_day),
    (visa, u, 'Visa (contoh)', 'credit_card', 'IDR', -1200000, start_day),
    (usd, u, 'Rekening USD (contoh)', 'bank', 'USD', 1500, start_day);

  -- Arus kas 4 bulan lalu sampai hari ini.
  for i in 0..4 loop
    m := (start_day + make_interval(months => i))::date;
    for r in select * from (values
      ('income', 'Gaji', bca, 18000000, 0, 'Gaji bulanan'),
      ('income', 'Usaha', bca, 2500000, 14, 'Proyek sampingan'),
      ('expense', 'Tempat Tinggal', bca, 1200000, 1, 'IPL dan keamanan'),
      ('expense', 'Listrik, Air & Internet', bca, 950000, 2, 'Listrik dan internet'),
      ('expense', 'Belanja Harian', visa, 1350000, 1, 'Supermarket'),
      ('expense', 'Makan & Minum', visa, 820000, 2, 'Makan keluarga'),
      ('expense', 'Makan & Minum', gopay, 350000, 9, 'Kopi dan makan siang'),
      ('expense', 'Transportasi', gopay, 450000, 5, 'Ojek dan tol'),
      ('expense', 'Belanja Harian', visa, 1150000, 15, 'Belanja mingguan'),
      ('expense', 'Hiburan', visa, 400000, 19, 'Bioskop dan langganan'),
      ('expense', 'Kesehatan', cash, 300000, 11, 'Apotek'),
      ('expense', 'Keluarga', bca, 1000000, 3, 'Kirim orang tua')
    ) as v (kind, cat, acc, amount, day_offset, note) loop
      if m + r.day_offset <= today then
        insert into public.transactions (user_id, kind, account_id, currency, amount, category_id, occurred_on, note)
        values (u, r.kind, r.acc, 'IDR', round(r.amount * (1 + i * 0.03)),
          (select id from public.categories c where c.user_id = u and c.kind = r.kind and c.name = r.cat),
          m + r.day_offset, r.note);
      end if;
    end loop;
    if m + 12 <= today then
      insert into public.transactions (user_id, kind, account_id, currency, amount, to_account_id, to_currency, to_amount, occurred_on, note) values
        (u, 'transfer', bca, 'IDR', 3000000, visa, 'IDR', 3000000, m + 12, 'Bayar tagihan kartu'),
        (u, 'transfer', bca, 'IDR', 1000000, gopay, 'IDR', 1000000, m + 12, 'Isi GoPay');
    end if;
  end loop;

  -- Investasi; harga terakhir diganti harga otomatis saat aplikasi dibuka.
  for r in select * from (values
    ('stock_id', 'BBCA', 'Bank Central Asia', 'IDR', 2000, 6400, 5950, bca),
    ('stock_id', 'TLKM', 'Telkom Indonesia', 'IDR', 3000, 2900, 3000, null),
    ('stock_global', 'AAPL', 'Apple', 'USD', 4, 255, 350, usd),
    ('crypto', 'BTC', 'Bitcoin', 'IDR', 0.02, 950000000, 1010000000, null),
    ('crypto', 'ETH', 'Ethereum', 'IDR', 0.25, 40000000, 42000000, null),
    ('gold', 'XAU', 'Emas batangan', 'IDR', 15, 1900000, 2225000, null),
    ('forex', 'USD', 'Dolar AS tunai', 'IDR', 400, 16500, 18400, null)
  ) as v (cls, sym, nm, cur, qty, price, last, acc) loop
    h := md5('dummy-' || r.sym || r.cls || u)::uuid;
    insert into public.holdings (id, user_id, asset_class, symbol, name, currency, last_price, last_price_at)
      values (h, u, r.cls, r.sym, r.nm || ' (contoh)', r.cur, r.last, now());
    insert into public.asset_transactions (user_id, holding_id, side, quantity, price, fee, currency, account_id, occurred_on)
      values (u, h, 'buy', r.qty, r.price, 0, r.cur, r.acc::uuid, start_day + 20);
    if r.sym = 'BBCA' then
      insert into public.asset_transactions (user_id, holding_id, side, quantity, price, fee, currency, account_id, occurred_on)
        values (u, h, 'sell', 300, 6700, 5000, 'IDR', bca, start_day + 50);
    end if;
  end loop;

  insert into public.liabilities (id, user_id, name, kind, opening_principal, annual_rate, monthly_payment, due_day, created_at) values
    (loan, u, 'Cicilan motor (contoh)', 'vehicle', 18000000, 12, 1100000, 10, start_day),
    (md5('dummy-pay' || u)::uuid, u, 'Paylater (contoh)', 'paylater', 2400000, 24, 450000, 25, start_day);
  for i in 0..3 loop
    insert into public.liability_payments (user_id, liability_id, account_id, principal, interest, paid_on) values
      (u, loan, bca, 920000 + i * 9000, 180000 - i * 9000, (start_day + make_interval(months => i, days => 8))::date),
      (u, md5('dummy-pay' || u)::uuid, bca, 402000 + i * 8000, 48000 - i * 8000, (start_day + make_interval(months => i, days => 23))::date);
  end loop;

  for r in select * from (values
    ('rumah', 'DP rumah (contoh)', 'house', 200000000, 36, 3000000, 'acc', bca, 60),
    ('nikah', 'Dana nikah (contoh)', 'wedding', 60000000, 18, 1500000, 'acc', bca, 30),
    ('pensiun', 'Pensiun (contoh)', 'retirement', 2000000000, 300, 1000000, 'hold', md5('dummy-XAUgold' || u)::uuid, 100)
  ) as v (k, nm, kind, target, months, plan, src, sid, pct) loop
    goal := md5('dummy-goal-' || r.k || u)::uuid;
    insert into public.goals (id, user_id, name, kind, target_amount, target_date, monthly_plan)
      values (goal, u, r.nm, r.kind, r.target, (today + make_interval(months => r.months))::date, r.plan);
    insert into public.goal_allocations (user_id, goal_id, account_id, holding_id, percent)
      values (u, goal, case when r.src = 'acc' then r.sid end, case when r.src = 'hold' then r.sid end, r.pct);
  end loop;

  -- Tren contoh 90 hari; perkiraan, bukan nilai historis.
  select coalesce(sum(case when balance > 0 then balance * case when currency = 'USD' then 18400 else 1 end end), 0),
    coalesce(-sum(case when balance < 0 then balance end), 0)
    into assets, debts from public.account_balances where user_id = u;
  assets := assets + (select sum(x.q * g.last_price * case when g.currency = 'USD' then 18400 else 1 end)
    from public.holdings g join (select holding_id, sum(case when side = 'buy' then quantity else -quantity end) q
      from public.asset_transactions where user_id = u group by 1) x on x.holding_id = g.id where g.user_id = u);
  debts := debts + (select sum(opening_principal) from public.liabilities where user_id = u)
    - (select sum(principal) from public.liability_payments where user_id = u);
  insert into public.net_worth_snapshots (user_id, day, assets, liabilities)
    select u, today - d, round(assets * (1 - d * 0.0016 + sin(d / 6.0)::numeric * 0.008), 2), round(debts * (1 + d * 0.002), 2)
    from generate_series(1, 90) d on conflict do nothing;
end $$;

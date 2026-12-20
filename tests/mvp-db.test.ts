import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeAll, beforeEach, expect, it } from "vitest";

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const TABLES = [
  "transactions", "import_batches", "holdings", "asset_transactions", "liabilities", "liability_payments",
  "goals", "goal_allocations", "net_worth_snapshots", "account_balances", "monthly_cashflow",
];
let db: PGlite;

async function as(user: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('test.uid', $1, true)", [user ?? ""]);
  await db.exec(`set local role ${user ? "authenticated" : "anon"}`);
}
const rowsOf = async <T = Record<string, string>>(sql: string) => (await db.query<T>(sql)).rows;
const one = async (sql: string) => (await rowsOf<{ id: string }>(sql))[0].id;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role service_role bypassrls; create role anon; create role authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  `);
  for (const file of ["20261203000001_fondasi", "20261203000002_mvp","20261218000001_market"]) {
    await db.exec(readFileSync(`supabase/migrations/${file}.sql`, "utf8"));
  }
  await db.exec(`insert into auth.users values ('${A}', '{}'), ('${B}', '{}')`);
});
beforeEach(() => db.exec("begin"));
afterEach(() => db.exec("rollback"));

async function seed(user: string) {
  await as(user);
  const account = (name: string, kind: string, balance: number) =>
    one(`insert into accounts (name, kind, opening_balance, opening_date)
      values ('${name}', '${kind}', ${balance}, '2026-01-01') returning id`);
  return {
    bank: await account("Bank", "bank", 1000),
    card: await account("Kartu", "credit_card", 0),
    holding: await one(`insert into holdings (asset_class, symbol, name, currency)
      values ('crypto', 'BTC', 'Bitcoin', 'IDR') returning id`),
    loan: await one(`insert into liabilities (name, kind, opening_principal, monthly_payment, due_day)
      values ('KPR', 'kpr', 500, 50, 5) returning id`),
    goal: await one(`insert into goals (name, kind, target_amount, target_date)
      values ('Rumah', 'house', 100, '2030-01-01') returning id`),
    category: await one("select id from categories where kind = 'expense' limit 1"),
  };
}
type Seed = Awaited<ReturnType<typeof seed>>;

const spend = (account: string, amount = 10, date = "2026-01-02") =>
  `insert into transactions (kind, account_id, currency, amount, occurred_on)
   values ('expense', '${account}', 'IDR', ${amount}, '${date}')`;
const buy = (s: Seed, account: string | null = null) =>
  `insert into asset_transactions (holding_id, side, quantity, price, fee, currency, account_id, occurred_on)
   values ('${s.holding}', 'buy', 2, 100, 5, 'IDR', ${account ? `'${account}'` : "null"}, '2026-01-03')`;
const pay = (s: Seed, account: string | null = null) =>
  `insert into liability_payments (liability_id, account_id, principal, interest, paid_on)
   values ('${s.loan}', ${account ? `'${account}'` : "null"}, 40, 10, '2026-01-05')`;
const allocate = (goal: string, account: string, percent: number) =>
  `insert into goal_allocations (goal_id, account_id, percent) values ('${goal}', '${account}', ${percent})`;

it("saldo: belanja, transfer, aset, dan cicilan tidak terhitung ganda", async () => {
  const s = await seed(A);
  await db.exec(spend(s.bank));
  await db.exec(spend(s.bank, 999, "2025-12-31")); // sebelum saldo awal
  await db.exec(spend(s.card));
  await db.exec(`insert into transactions
    (kind, account_id, currency, amount, to_account_id, to_currency, to_amount, occurred_on)
    values ('transfer', '${s.bank}', 'IDR', 10, '${s.card}', 'IDR', 10, '2026-01-03')`);
  await db.exec(buy(s, s.bank));
  await db.exec(pay(s, s.bank));
  const balance = async (id: string) =>
    Number((await rowsOf(`select balance from account_balances where id = '${id}'`))[0].balance);
  expect(await balance(s.bank)).toBe(1000 - 10 - 10 - 205 - 50);
  expect(await balance(s.card)).toBe(0);
  const flow = await rowsOf("select kind, total from monthly_cashflow where month = '2026-01' order by kind");
  expect(flow.map((r) => [r.kind, Number(r.total)])).toEqual([["expense", 20], ["loan_interest", 10]]);
});

it.each(TABLES)("data A tidak terlihat B, dan anon ditolak: %s", async (table) => {
  const s = await seed(A);
  await db.exec(spend(s.bank));
  await db.exec("insert into import_batches (filename) values ('f')");
  await db.exec("insert into net_worth_snapshots (day, assets, liabilities) values ('2026-01-01', 1, 0)");
  await db.exec(buy(s));
  await db.exec(pay(s));
  await db.exec(allocate(s.goal, s.bank, 50));
  expect((await rowsOf(`select * from ${table}`)).length).toBeGreaterThan(0);
  await as(B);
  expect(await rowsOf(`select * from ${table} where user_id = '${A}'`)).toEqual([]);
  await as(null);
  await expect(db.query(`select * from ${table}`)).rejects.toThrow(/permission denied/);
});

const CROSS: [string, (s: Seed) => string][] = [
  ["rekening", (s) => spend(s.bank)],
  ["aset", (s) => buy(s)],
  ["utang", (s) => pay(s)],
  ["tujuan", (s) => allocate(s.goal, s.bank, 5)],
];
it.each(CROSS)("B tidak bisa menunjuk %s milik A", async (_, sql) => {
  const s = await seed(A);
  await as(B);
  await expect(db.exec(sql(s))).rejects.toThrow(/foreign key/);
});

it("impor: duplikat dilewati, rekening orang lain ditolak, batal menghapus baris", async () => {
  const s = await seed(A);
  const rows = JSON.stringify([
    { kind: "expense", amount: "5", category_id: s.category, occurred_on: "2026-01-02", note: "x", fingerprint: "f1" },
    { kind: "income", amount: "7", category_id: null, occurred_on: "2026-01-02", note: "y", fingerprint: "f2" },
  ]);
  const run = async () =>
    (await db.query<{ n: number }>("select import_transactions($1, 'a.csv', $2) as n", [s.bank, rows])).rows[0].n;
  expect(await run()).toBe(2);
  expect(await run()).toBe(0);
  expect(await rowsOf("select * from import_batches")).toHaveLength(1);
  await db.exec("delete from import_batches");
  expect(await rowsOf("select * from transactions")).toEqual([]);
  await as(B);
  await expect(run()).rejects.toThrow(/account_not_found/);
});

it("alokasi satu sumber maksimal 100%", async () => {
  const s = await seed(A);
  const other = await one(`insert into goals (name, kind, target_amount, target_date)
    values ('Mobil', 'car', 1, '2030-01-01') returning id`);
  await db.exec(allocate(s.goal, s.bank, 60));
  await expect(db.exec(allocate(other, s.bank, 41))).rejects.toThrow(/allocation_over_100/);
});

it("kategori beda jenis ditolak", async () => {
  const s = await seed(A);
  await expect(
    db.exec(`insert into transactions (kind, account_id, currency, amount, occurred_on, category_id)
      values ('income', '${s.bank}', 'IDR', 1, '2026-01-02', '${s.category}')`),
  ).rejects.toThrow(/foreign key/);
});

it("mata uang rekening terkunci setelah dipakai", async () => {
  const s = await seed(A);
  await db.exec(spend(s.bank));
  await expect(db.exec(`update accounts set currency = 'USD' where id = '${s.bank}'`)).rejects.toThrow(/foreign key/);
});

it("menghapus pengguna menghapus semua datanya", async () => {
  const s = await seed(A);
  await db.exec(spend(s.bank));
  await db.exec(buy(s, s.bank));
  await db.exec(pay(s, s.bank));
  await db.exec(allocate(s.goal, s.bank, 60));
  await db.exec("reset role");
  await db.exec(`delete from auth.users where id = '${A}'`);
  expect(await rowsOf(`select 1 from transactions where user_id = '${A}'`)).toEqual([]);
});

it("shares active symbols without owners, and denies user access to worker data", async () => {
  for (const user of [A,B]) {
    const { holding } = await seed(user);
    await db.exec(`insert into asset_transactions(holding_id,side,quantity,price,currency,occurred_on)
      values('${holding}','buy',1,100,'IDR',current_date)`);
  }
  await db.exec("set local role service_role");
  expect(await rowsOf("select * from market_targets()")).toEqual([{asset_class:"crypto",symbol:"BTC",automatic:true}]);
  await as(A);
  expect(await rowsOf("select has_function_privilege('market_targets()', 'execute') as ok, has_table_privilege('market_jobs','select') as access"))
    .toEqual([{ok:false,access:false}]);
  await as(null);
  await expect(rowsOf("select * from market_prices")).rejects.toThrow(/permission denied/);
});

it("reserves each article version once, shares summaries, and enforces daily limits", async () => {
  await db.exec("set local role service_role");
  await db.exec(`insert into market_articles values ('a','https://example.org','Title','Publisher',now(),'v1');
    insert into market_topics values ('saham BBCA','a'),('saham BBRI','a')`);
  const pending = "select id from market_pending('cfg')";
  expect(await rowsOf(pending)).toHaveLength(1);
  const claim = `select * from market_claim('ai','[{"key":"a:v1:cfg","slot":"1"}]')`;
  expect(await rowsOf(claim)).toHaveLength(1);
  expect(await rowsOf(claim.replace('"1"','"2"'))).toHaveLength(0);
  expect(await rowsOf(pending)).toHaveLength(0);
  await db.exec("insert into market_analysis values ('a','v1','cfg','Pasar','Title')");
  const feed = "select summary from market_feed(array['saham BBCA','saham BBRI'],'cfg')";
  expect(await rowsOf(feed)).toEqual([{summary:"Title"},{summary:"Title"}]);
  await db.exec("update market_articles set version='v2'");
  expect(await rowsOf(feed)).toEqual([{summary:null},{summary:null}]);
  expect(await rowsOf(pending)).toHaveLength(1);
  await db.exec("update market_budget set used=12");
  expect(await rowsOf(claim.replace('v1','v2'))).toHaveLength(0);
});

it("backs off failures, caps attempts and permits a new price slot", async () => {
  await db.exec("set local role service_role");
  const claim = `select * from market_claim('price','[{"key":"BBCA","slot":"1"}]')`;
  for (let i=0; i<3; i++) {
    expect(await rowsOf(claim)).toHaveLength(1);
    expect(await rowsOf(claim)).toHaveLength(0);
    await db.exec("update market_jobs set retry_at=now()-interval '1 hour'");
  }
  expect(await rowsOf(claim)).toHaveLength(0);
  expect(await rowsOf(claim.replace('"1"','"2"'))).toHaveLength(1);
  await db.exec("select market_cleanup()");
});

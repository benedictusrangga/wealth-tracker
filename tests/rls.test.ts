import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, afterEach, describe, expect, it } from "vitest";

// Postgres lokal dengan tiruan minimal skema auth Supabase.
const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
let db: PGlite;

async function as(user: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('test.uid', $1, true)", [user ?? ""]);
  await db.exec(`set local role ${user ? "authenticated" : "anon"}`);
}
const count = async (sql: string) => (await db.query(sql)).rows.length;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    insert into auth.users values ('${A}', '{"display_name":"A"}');
  `);
  await db.exec(readFileSync("supabase/migrations/20261203000001_fondasi.sql", "utf8"));
  await db.exec(`
    insert into auth.users values ('${B}', '{"display_name":"B"}');
    insert into public.accounts (user_id, name, kind) values
      ('${A}', 'Rek A', 'bank'), ('${B}', 'Rek B', 'bank');
  `);
});
beforeEach(() => db.exec("begin"));
afterEach(() => db.exec("rollback"));

describe("isolasi pengguna", () => {
  it("pengguna lama dan baru mendapat profil serta kategori", async () => {
    for (const user of [A, B]) {
      await as(user);
      expect(await count("select * from profiles")).toBe(1);
      expect(await count("select * from categories")).toBe(18);
    }
  });

  it.each(["profiles", "accounts", "categories"])("hanya melihat miliknya: %s", async (table) => {
    await as(A);
    expect(await count(`select * from ${table}`)).toBeGreaterThan(0);
    expect(await count(`select * from ${table} where user_id <> '${A}'`)).toBe(0);
  });

  it("tidak bisa mengubah atau menghapus milik orang lain", async () => {
    await as(A);
    expect(await count(`update accounts set name = 'x' where user_id = '${B}' returning id`)).toBe(0);
    expect(await count(`delete from accounts where user_id = '${B}' returning id`)).toBe(0);
    expect(await count(`delete from categories where user_id = '${B}' returning id`)).toBe(0);
    expect(
      await count(`update profiles set display_name = 'x' where user_id = '${B}' returning user_id`),
    ).toBe(0);
  });

  it("tidak bisa menyisipkan atas nama orang lain", async () => {
    await as(A);
    await expect(
      db.exec(`insert into accounts (user_id, name, kind) values ('${B}', 'x', 'bank')`),
    ).rejects.toThrow(/row-level security/);
  });

  it("tidak bisa memindahkan kepemilikan", async () => {
    await as(A);
    await expect(db.exec(`update accounts set user_id = '${B}'`)).rejects.toThrow(/row-level security/);
  });

  it("tidak bisa menunjuk kategori milik orang lain", async () => {
    const { rows } = await db.query<{ id: string }>(
      `select id from categories where user_id = '${B}' and kind = 'expense' limit 1`,
    );
    await as(A);
    await expect(
      db.exec(`insert into categories (name, kind, parent_id) values ('x', 'expense', '${rows[0].id}')`),
    ).rejects.toThrow(/foreign key/);
  });

  it("pemilik bisa CRUD rekeningnya", async () => {
    await as(A);
    await db.exec("insert into accounts (name, kind, opening_balance) values ('Baru', 'cash', 12.34)");
    expect(await count("update accounts set name = 'Ganti' where name = 'Baru' returning id")).toBe(1);
    expect(await count("delete from accounts where name = 'Ganti' returning id")).toBe(1);
  });

  it.each(["profiles", "accounts", "categories"])("tanpa login ditolak: %s", async (table) => {
    await as(null);
    await expect(db.query(`select * from ${table}`)).rejects.toThrow(/permission denied/);
  });

  it("fungsi internal tidak bisa dipanggil pengguna", async () => {
    await as(A);
    await expect(db.query(`select private.seed_user('${B}', 'x')`)).rejects.toThrow(/permission denied/);
  });
});

import "server-only";
import { cache } from "react";
import { requireUser } from "./auth";
import { fetchAll } from "./db";
import {
  convert, dueDate, daysBetween, freeMoney, healthScore, monthlyActions, position, requiredMonthly, shiftMonth,
  type AssetTrade,
} from "./finance";
import { formatRupiah, todayJakarta } from "./format";
import { ASSET_CLASSES } from "./labels";
import { readPrices, shared } from "./market/store";
import { getQuote, getRates, type AssetClass } from "./prices";
import { createClient } from "./supabase/server";

export type Account = {
  id: string; name: string; kind: "bank" | "cash" | "ewallet" | "credit_card"; currency: string;
  opening_balance: number; opening_date: string; balance: number;
};
export type Category = { id: string; name: string; kind: "income" | "expense" };
export type Trade = AssetTrade & { id: string; holding_id: string; currency: string; account_id: string | null };
type HoldingRow = {
  id: string; asset_class: AssetClass; symbol: string; name: string; currency: string;
  price_mode: "auto" | "manual"; last_price: number | null; last_price_at: string | null;
};
export type Loan = {
  id: string; name: string; kind: string; opening_principal: number; annual_rate: number;
  monthly_payment: number; due_day: number; created_at: string;
};
export type Payment = {
  id: string; liability_id: string; account_id: string | null; principal: number; interest: number; paid_on: string;
};
export type Goal = { id: string; name: string; kind: string; target_amount: number; target_date: string; monthly_plan: number };
export type Allocation = { id: string; goal_id: string; account_id: string | null; holding_id: string | null; percent: number };
type Flow = { month: string; kind: string; category_id: string | null; currency: string; total: number };
export type Snapshot = { day: string; assets: number; liabilities: number };

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

async function all<T>(table: string, columns = "*", order: string[] = ["created_at", "id"]) {
  const supabase = await createClient();
  return fetchAll<T>((from, to) => {
    let query = supabase.from(table).select(columns);
    for (const column of order) query = query.order(column);
    return query.range(from, to);
  });
}

export const getAccounts = cache(async () => {
  await requireUser();
  return all<Account>("account_balances");
});
export const getCategories = cache(async () => {
  await requireUser();
  return all<Category>("categories", "id, name, kind", ["name", "id"]);
});

const getFlows = cache(async () => {
  await requireUser();
  return all<Flow>("monthly_cashflow", "month, kind, category_id, currency, total", ["month", "kind", "category_id", "currency"]);
});

export const getCashflow = cache(async () => {
  const [flows, fx, categories] = await Promise.all([getFlows(), getRates(), getCategories()]);
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return (month: string) => {
    const byCategory = new Map<string, { kind: "income" | "expense"; name: string; total: number }>();
    let income = 0, expense = 0, missing = 0;
    for (const row of flows) {
      if (row.month !== month) continue;
      const total = convert(row.total, row.currency, "IDR", fx?.rates ?? null);
      if (total === null) { missing++; continue; }
      const kind = row.kind === "income" ? "income" : "expense";
      if (kind === "income") income += total; else expense += total;
      const name = row.kind === "loan_interest" ? "Bunga cicilan" : names.get(row.category_id ?? "") ?? "Tanpa kategori";
      const key = `${kind}|${name}`;
      const item = byCategory.get(key) ?? { kind, name, total: 0 };
      item.total += total;
      byCategory.set(key, item);
    }
    const categoriesOut = [...byCategory.values()].sort((a, b) => b.total - a.total);
    return { month, income, expense, savings: income - expense, missing, categories: categoriesOut, hasData: income > 0 || expense > 0 };
  };
});

export const getOverview = cache(async () => {
  await requireUser();
  const [accounts, rows, trades, loanRows, payments, goalRows, allocations, fx, cashflow] = await Promise.all([
    getAccounts(), all<HoldingRow>("holdings"), all<Trade>("asset_transactions"), all<Loan>("liabilities"),
    all<Payment>("liability_payments"), all<Goal>("goals"), all<Allocation>("goal_allocations"),
    getRates(), getCashflow(),
  ]);
  const rates = fx?.rates ?? null;
  const today = todayJakarta();
  const month = today.slice(0, 7);
  let issues = 0;

  const cash = accounts.map((a) => {
    const idr = convert(a.balance, a.currency, "IDR", rates);
    if (idr === null && a.balance !== 0) issues++;
    return { ...a, idr: a.balance === 0 ? 0 : idr };
  });

  const prices = await readPrices(rows);
  const holdings = await Promise.all(rows.map(async (h) => {
    const own = trades.filter((t) => t.holding_id === h.id);
    const pos = position(own);
    const quote = h.price_mode === "auto" && pos && pos.quantity > 0
      ? await getQuote(h.asset_class, h.symbol, h.currency, fx, prices) : null;
    const useQuote = quote && !(shared && h.last_price !== null && h.last_price_at && Date.parse(h.last_price_at) > Date.parse(quote.at));
    const price = useQuote ? quote.price : h.last_price;
    const value = pos && price !== null ? pos.quantity * price : null;
    const idr = pos && pos.quantity === 0 ? 0 : value === null ? null : convert(value, h.currency, "IDR", rates);
    return {
      ...h, trades: own, pos, price, value, idr,
      priceAt: useQuote ? quote.at : h.last_price_at,
      live: Boolean(useQuote && !quote.stale),
      daily: shared,
      stale: shared && h.price_mode === "auto" && !!pos && pos.quantity > 0 && price !== null && (!useQuote || quote.stale),
      profit: pos && value !== null ? value - pos.cost : null,
    };
  }));
  for (const h of holdings) if (h.idr === null) issues++;

  const loans = loanRows.map((l) => {
    const own = payments.filter((p) => p.liability_id === l.id);
    const remaining = Math.max(0, l.opening_principal - sum(own.map((p) => p.principal)));
    const interest = (remaining * l.annual_rate) / 1200;
    const thisDue = dueDate(month, l.due_day);
    const added = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(l.created_at));
    const paid = sum(own.filter((p) => p.paid_on.startsWith(month)).map((p) => p.principal + p.interest));
    const payment = Math.min(l.monthly_payment, remaining + interest);
    // Utang yang baru dicatat setelah jatuh tempo bulan ini mulai bulan depan.
    const unpaid = thisDue < added ? 0 : Math.min(payment, Math.max(0, l.monthly_payment - paid));
    const due = remaining === 0 ? null : unpaid > 0.5 ? thisDue : dueDate(shiftMonth(month, 1), l.due_day);
    return { ...l, payments: own, remaining, interest, payment, unpaid, due, days: due ? daysBetween(today, due) : null };
  });

  const source = new Map<string, { name: string; idr: number | null }>([
    ...cash.map((a) => [a.id, a] as const), ...holdings.map((h) => [h.id, h] as const),
  ]);
  const goals = goalRows.map((g) => {
    const own = allocations.filter((a) => a.goal_id === g.id).map((a) => {
      const from = source.get(a.account_id ?? a.holding_id ?? "");
      const idr = from?.idr ?? null;
      return { ...a, name: from?.name ?? "?", idr: idr === null ? null : (Math.max(0, idr) * a.percent) / 100 };
    });
    const current = sum(own.map((a) => a.idr ?? 0));
    return {
      ...g, allocations: own, current, complete: own.every((a) => a.idr !== null),
      required: requiredMonthly(g.target_amount, current, today, g.target_date),
      done: current >= g.target_amount, late: g.target_date < today,
    };
  });

  // Negatif pada rekening mana pun adalah utang.
  const cashAssets = sum(cash.map((a) => Math.max(0, a.idr ?? 0)));
  const invested = sum(holdings.map((h) => h.idr ?? 0));
  const assets = cashAssets + invested;
  const liabilities = sum(cash.map((a) => Math.max(0, -(a.idr ?? 0)))) + sum(loans.map((l) => l.remaining));
  const classes = (Object.keys(ASSET_CLASSES) as AssetClass[])
    .map((key) => ({ key: key as string, label: ASSET_CLASSES[key], value: sum(holdings.filter((h) => h.asset_class === key).map((h) => h.idr ?? 0)) }));
  const allocation = [{ key: "cash", label: "Kas & bank", value: cashAssets }, ...classes].filter((c) => c.value > 0);
  const top = [...classes].sort((a, b) => b.value - a.value)[0];

  const now = cashflow(month);
  const before = cashflow(shiftMonth(month, -1));
  const past = [-1, -2, -3].map((d) => cashflow(shiftMonth(month, d))).filter((m) => m.hasData);
  const base = past.length ? past : now.hasData ? [now] : [];
  const average = (pick: (m: typeof now) => number) => (base.length ? sum(base.map(pick)) / base.length : 0);

  const principalPaid = sum(payments.filter((p) => p.paid_on.startsWith(month)).map((p) => p.principal));
  const unpaidDues = sum(loans.map((l) => l.unpaid));
  const goalPlans = sum(goals.filter((g) => !g.done).map((g) => g.monthly_plan));
  const free = freeMoney({ income: now.income, expense: now.expense, principalPaid, unpaidDues, goalPlans });

  const health = {
    income: average((m) => m.income), expense: average((m) => m.expense),
    liquid: sum(cash.filter((a) => a.kind !== "credit_card").map((a) => Math.max(0, a.idr ?? 0))),
    monthlyDebt: sum(loans.map((l) => (l.remaining > 0 ? l.payment : 0))),
    assets, liabilities, topClassShare: invested > 0 ? top.value / invested : null,
    overdue: loans.some((l) => l.remaining > 0) ? loans.filter((l) => l.unpaid > 0.5 && l.days !== null && l.days < 0).length : undefined,
  };
  const actions = monthlyActions({
    ...health, topClassLabel: invested > 0 ? top.label : null,
    dueSoon: loans
      .filter((l) => l.unpaid > 0.5 && l.days !== null && l.days <= 7)
      .sort((a, b) => a.days! - b.days!)
      .map((l) => ({ name: l.name, days: l.days!, amount: l.unpaid })),
    overspend: now.categories
      .filter((c) => c.kind === "expense")
      .map((c) => ({ name: c.name, now: c.total, before: before.categories.find((b) => b.kind === "expense" && b.name === c.name)?.total ?? 0 }))
      .filter((c) => c.before > 0 && c.now > c.before * 1.2)
      .sort((a, b) => b.now - b.before - (a.now - a.before)),
    goalsBehind: goals.filter((g) => !g.done && g.complete && g.required > g.monthly_plan * 1.01)
      .map((g) => ({ name: g.name, plan: g.monthly_plan, required: g.required })),
    priceIssues: issues, hasGoals: goals.length > 0, hasHoldings: holdings.length > 0, free, rupiah: formatRupiah,
  });

  return {
    today, month, accounts: cash, holdings, loans, goals, staleMarket: fx?.stale || holdings.some(h => h.stale), daily: shared, fxAt: fx?.at ?? null, issues,
    assets, liabilities, netWorth: assets - liabilities, allocation, now, before, base: base.length, usesCurrentMonth: !past.length,
    free: { value: free, income: now.income, expense: now.expense, principalPaid, unpaidDues, goalPlans },
    health: healthScore(health), actions, empty: !accounts.length && !holdings.length && !loans.length,
  };
});
export type Overview = Awaited<ReturnType<typeof getOverview>>;

export const getSnapshots = cache(async () => {
  await requireUser();
  return all<Snapshot>("net_worth_snapshots", "day, assets, liabilities", ["day"]);
});

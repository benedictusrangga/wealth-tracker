import { getUser } from "@/lib/auth";
import { fetchAll } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";

const TABLES = [
  "profiles", "accounts", "categories", "import_batches", "transactions", "holdings", "asset_transactions",
  "liabilities", "liability_payments", "goals", "goal_allocations", "net_worth_snapshots",
];

export async function GET() {
  if (!(await getUser())) return new Response("Masuk dulu.", { status: 401 });
  const supabase = await createClient();
  const result: Record<string, unknown> = { exported_at: new Date().toISOString() };
  for (const table of TABLES) {
    const key = table === "net_worth_snapshots" ? "day" : table === "profiles" ? "user_id" : "id";
    result[table] = await fetchAll((from, to) => supabase.from(table).select("*").order(key).range(from, to));
  }
  return new Response(JSON.stringify(result, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wealth-tracker.json"',
      "Cache-Control": "no-store",
    },
  });
}

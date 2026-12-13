export type Mapping = {
  date: number;
  note: number;
  category: number; // -1 = tidak ada
  mode: "signed" | "split";
  amount: number;
  income: number;
  expense: number;
  dateFormat: "dmy" | "mdy" | "ymd";
  numberFormat: "id" | "en";
};
export type Cell = string | number | boolean | Date | null | undefined;
export type ParsedRow = {
  line: number;
  kind: "income" | "expense";
  amount: string;
  occurred_on: string;
  note: string;
  category: string;
};

export function parseDate(cell: Cell, format: Mapping["dateFormat"]): string | null {
  if (cell instanceof Date) return isNaN(+cell) ? null : cell.toISOString().slice(0, 10);
  const parts = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})(?:[ T].*)?$/.exec(String(cell ?? "").trim());
  if (!parts) return null;
  const [a, b, c] = parts.slice(1).map(Number);
  const [rawYear, m, d] = format === "ymd" ? [a, b, c] : format === "dmy" ? [c, b, a] : [c, a, b];
  const y = rawYear < 100 ? rawYear + 2000 : rawYear;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (y < 1990 || y > 2100 || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date.toISOString().slice(0, 10);
}

/** Mengembalikan angka desimal bertitik, atau null. */
export function parseAmount(cell: Cell, format: Mapping["numberFormat"]): string | null {
  if (typeof cell === "number") return Number.isFinite(cell) ? cell.toFixed(2) : null;
  let text = String(cell ?? "").replace(/\s|Rp\.?|IDR/gi, "");
  let sign = "";
  if (/^\(.*\)$/.test(text)) [sign, text] = ["-", text.slice(1, -1)];
  const suffix = /(DB|CR)$/i.exec(text);
  if (suffix) {
    text = text.slice(0, -2);
    if (/DB/i.test(suffix[1])) sign = "-";
  }
  if (/^[+-]/.test(text)) {
    if (text[0] === "-") sign = "-";
    text = text.slice(1);
  }
  const [group, decimal] = format === "id" ? ["\\.", ","] : [",", "\\."];
  if (!new RegExp(`^(\\d{1,3}(${group}\\d{3})+|\\d+)(${decimal}\\d{1,2})?$`).test(text)) return null;
  const value = format === "id" ? text.replaceAll(".", "").replace(",", ".") : text.replaceAll(",", "");
  return sign + value;
}

const isBlank = (cell: Cell) => cell === null || cell === undefined || String(cell).trim() === "";

export function parseRows(rows: Cell[][], map: Mapping) {
  const ok: ParsedRow[] = [];
  const errors: { line: number; message: string }[] = [];
  rows.forEach((row, i) => {
    const line = i + 2; // baris 1 adalah judul kolom
    if (row.every(isBlank)) return;
    const fail = (message: string) => void errors.push({ line, message });
    const occurred_on = parseDate(row[map.date], map.dateFormat);
    if (!occurred_on) return fail("Tanggal tidak terbaca");

    let signed: string | null;
    if (map.mode === "signed") {
      signed = parseAmount(row[map.amount], map.numberFormat);
    } else {
      const read = (index: number) => (isBlank(row[index]) ? "0" : parseAmount(row[index], map.numberFormat));
      const income = read(map.income);
      const expense = read(map.expense);
      if (income === null || expense === null) return fail("Jumlah tidak terbaca atau nol");
      if (Number(income) !== 0 && Number(expense) !== 0) return fail("Kolom masuk dan keluar terisi bersamaan");
      signed = Number(income) !== 0 ? income.replace("-", "") : `-${expense.replace("-", "")}`;
    }
    const amount = Math.abs(Number(signed));
    if (signed === null || !(amount > 0 && amount <= 1e13)) return fail("Jumlah tidak terbaca atau nol");
    ok.push({
      line,
      occurred_on,
      kind: signed.startsWith("-") ? "expense" : "income",
      amount: amount.toFixed(2),
      note: String(row[map.note] ?? "").trim().slice(0, 200),
      category: String(row[map.category] ?? "").trim().slice(0, 60),
    });
  });
  return { ok, errors };
}

/** Baris kembar dalam satu file dibedakan nomor urut, agar transaksi asli yang sama tidak hilang. */
export function fingerprintKeys(
  account: string,
  rows: Pick<ParsedRow, "kind" | "amount" | "occurred_on" | "note">[],
) {
  const seen = new Map<string, number>();
  return rows.map((r) => {
    const key = [account, r.occurred_on, r.kind, r.amount, r.note.toLowerCase()].join("|");
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return `${key}|${n}`;
  });
}

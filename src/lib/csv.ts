// Reads a catalogue from a CSV file saved by Excel or Google Sheets.

export type TableItem = { name: string; price: number; cost: number; prep: number | null; needs: string | null };

function cells(text: string): string[][] {
  const sep = (text.split("\n")[0].match(/;/g) ?? []).length > (text.split("\n")[0].match(/,/g) ?? []).length ? ";" : ",";
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows[rows.length - 1];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else if (c === '"') quoted = false; else row[row.length - 1] += c; }
    else if (c === '"') quoted = true;
    else if (c === sep) row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

const NAMES = { name: /^(name|item|product)$/, price: /^(price|selling price|rate)$/, cost: /^(cost|cost price|purchase cost)$/, prep: /^(days|prep|prep days|days to make)$/, needs: /^(needs|customer must send|required)$/ };

export function readTable(text: string): { items: TableItem[] } | { error: string } {
  const [head, ...rows] = cells(text.replace(/^\ufeff/, ""));
  const at = Object.fromEntries(Object.entries(NAMES).map(([k, re]) => [k, (head ?? []).findIndex((h) => re.test(h.toLowerCase().replace(/[,(]?\s*(₹|rs\.?|inr)\)?$/, "").trim()))])) as Record<keyof typeof NAMES, number>;
  if (at.name < 0 || at.price < 0 || at.cost < 0) return { error: "The first row should have the columns name, price and cost." };
  if (!rows.length) return { error: "There are no items in this file." };
  const money = (v: string | undefined) => { const n = Number((v ?? "").replace(/₹|rs\.?|,|\s/gi, "")); return v?.trim() && Number.isFinite(n) ? Math.round(n) : NaN; };
  const items: TableItem[] = [];
  for (const [i, r] of rows.entries()) {
    const price = money(r[at.price]), cost = money(r[at.cost]);
    if (!r[at.name] || Number.isNaN(price) || Number.isNaN(cost)) return { error: `Row ${i + 2} needs a name, a price and a cost.` };
    const days = at.prep >= 0 && r[at.prep] ? Number(r[at.prep]) : null;
    items.push({ name: r[at.name], price, cost, prep: days, needs: (at.needs >= 0 && r[at.needs]) || null });
  }
  return { items };
}

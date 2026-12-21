export function downloadEntriesCsv(entries, currency) {
  const cols = [
    "id",
    "description",
    "channel",
    "tag",
    "amount",
    "currency",
    "type",
  ];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = entries.map((e) => [
    e.id,
    e.title,
    e.channel,
    e.tag,
    ((e.amount || 0) * currency.rateFromUsd).toFixed(2),
    currency.code,
    e.isCredit ? "credit" : "debit",
  ]);
  const csv = [cols, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `networth-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

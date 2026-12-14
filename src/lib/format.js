export function fmt(n) {
  const v = Number.isFinite(n) ? n : 0;
  const sign = v < 0 ? "−" : "";
  return `${sign}₹${Math.round(Math.abs(v)).toLocaleString("en-IN")}`;
}

export function fmtSigned(n) {
  const v = Number.isFinite(n) ? n : 0;
  return v < 0 ? fmt(v) : `+${fmt(v)}`;
}

export function fmtPct(n) {
  if (!Number.isFinite(n)) return "0%";
  return `${n.toFixed(1).replace(/\.0$/, "")}%`;
}

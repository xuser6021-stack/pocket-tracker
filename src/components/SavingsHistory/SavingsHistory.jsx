import { ArrowDownRight, ArrowUpRight, RotateCcw } from "lucide-react";
import { fmt, fmtSigned } from "../../lib/format.js";
import { formatDayShort } from "../../lib/dates.js";
import { EmptyState } from "../ui/EmptyState.jsx";
import "./SavingsHistory.css";

function labelForType(type) {
  switch (type) {
    case "automatic": return "Daily saving";
    case "deposit": return "Deposit";
    case "withdrawal": return "Withdrawal";
    case "shortfall_coverage": return "Shortfall coverage";
    case "reversal": return "Reversal";
    default: return "Savings activity";
  }
}

/** Savings transactions, newest first. */
export function SavingsHistory({ transactions, onUndo }) {
  if (!transactions || transactions.length === 0) {
    return <EmptyState icon="💰" title="No savings activity yet" subtitle="Days you have money left over will start filling this in." />;
  }

  const rows = [...transactions].sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
  let running = 0;
  const history = rows.map((tx) => {
    const signed = tx.type === "withdrawal" || tx.type === "shortfall_coverage" ? -tx.amount : tx.amount;
    running += signed;
    return { ...tx, signed, balanceAfter: running };
  }).reverse();

  return (
    <div className="savings-history">
      {history.map((t) => {
        const isWithdrawal = t.type === "withdrawal" || t.type === "shortfall_coverage";
        const canUndo = typeof onUndo === "function" && t.type === "withdrawal";
        return (
          <div key={t.id} className="savings-history-item pt-fade-up">
            <span className={`savings-history-icon ${isWithdrawal ? "savings-history-icon--out" : "savings-history-icon--in"}`} aria-hidden="true">
              {isWithdrawal ? <ArrowDownRight size={16} strokeWidth={2.4} /> : <ArrowUpRight size={16} strokeWidth={2.4} />}
            </span>
            <span className="savings-history-body">
              <span className="savings-history-desc">{t.description || labelForType(t.type)}</span>
              <span className="savings-history-date">
                {formatDayShort(t.date)}{t.sourceDay ? ` · ${t.sourceDay}` : ""}
              </span>
              <span className="savings-history-meta">Balance after: {fmt(t.balanceAfter)}</span>
            </span>
            <span className="savings-history-actions">
              <span className={`savings-history-amount ${isWithdrawal ? "savings-history-amount--out" : "savings-history-amount--in"}`}>
                {fmtSigned(t.signed)}
              </span>
              {canUndo && (
                <button className="savings-history-undo" type="button" onClick={() => onUndo(t.id)}>
                  <RotateCcw size={14} /> Undo
                </button>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

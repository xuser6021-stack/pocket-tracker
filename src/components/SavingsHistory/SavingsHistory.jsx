import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { fmtSigned } from "../../lib/format.js";
import { formatDayShort } from "../../lib/dates.js";
import { EmptyState } from "../ui/EmptyState.jsx";
import "./SavingsHistory.css";

/** Savings transactions, newest first. `transactions` is expected pre-sorted. */
export function SavingsHistory({ transactions }) {
  if (!transactions || transactions.length === 0) {
    return <EmptyState icon="💰" title="No savings activity yet" subtitle="Days you have money left over will start filling this in." />;
  }

  return (
    <div className="savings-history">
      {transactions.map((t) => {
        const isWithdrawal = t.type === "withdrawal";
        const signed = isWithdrawal ? -t.amount : t.amount;
        return (
          <div key={t.id} className="savings-history-item pt-fade-up">
            <span className={`savings-history-icon ${isWithdrawal ? "savings-history-icon--out" : "savings-history-icon--in"}`} aria-hidden="true">
              {isWithdrawal ? <ArrowDownRight size={16} strokeWidth={2.4} /> : <ArrowUpRight size={16} strokeWidth={2.4} />}
            </span>
            <span className="savings-history-body">
              <span className="savings-history-desc">{t.description || (isWithdrawal ? "Withdrawal" : "Deposit")}</span>
              <span className="savings-history-date">{formatDayShort(t.date)}</span>
            </span>
            <span className={`savings-history-amount ${isWithdrawal ? "savings-history-amount--out" : "savings-history-amount--in"}`}>
              {fmtSigned(signed)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

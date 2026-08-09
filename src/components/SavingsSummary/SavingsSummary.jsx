import { PiggyBank } from "lucide-react";
import { fmt } from "../../lib/format.js";
import { Button } from "../ui/Button.jsx";
import "./SavingsSummary.css";

/**
 * The main Savings Wallet card — current balance plus lifetime totals.
 * @param {number} current
 * @param {number} totalSavedAmt
 * @param {number} totalWithdrawnAmt
 * @param {() => void} onAdd
 * @param {() => void} onUse
 */
export function SavingsSummary({ current, totalSavedAmt, totalWithdrawnAmt, onAdd, onUse }) {
  return (
    <div className="pt-card savings-summary pt-fade-up">
      <div className="savings-summary-hero">
        <span className="savings-summary-label">
          <PiggyBank size={15} strokeWidth={2.4} /> Savings
        </span>
        <span className="savings-summary-value">{fmt(current)}</span>
      </div>

      <div className="savings-summary-row-group">
        <div className="savings-summary-row">
          <span className="savings-summary-row-label">Total Saved</span>
          <span className="savings-summary-row-value">{fmt(totalSavedAmt)}</span>
        </div>
        <div className="savings-summary-row">
          <span className="savings-summary-row-label">Total Used</span>
          <span className="savings-summary-row-value savings-summary-row-value--spent">{fmt(totalWithdrawnAmt)}</span>
        </div>
      </div>

      <div className="savings-summary-actions">
        <Button variant="secondary" onClick={onAdd} type="button">Add to Savings</Button>
        <Button onClick={onUse} type="button" disabled={current <= 0}>Use Savings</Button>
      </div>
    </div>
  );
}

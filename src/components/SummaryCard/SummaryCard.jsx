import { fmt, fmtPct } from "../../lib/format.js";
import "./SummaryCard.css";

/**
 * @param {number} received
 * @param {number} spent
 * @param {number} saved
 * @param {boolean} isToday - if true, labels "saved" as "remaining" (in-progress day)
 */
export function SummaryCard({ received, spent, saved, isToday }) {
  const overspent = saved < 0;
  const rate = fmtPct(received ? (saved / received) * 100 : 0);
  const savedLabel = isToday ? "Remaining" : "Saved";

  return (
    <div className={`pt-card summary-card pt-fade-up ${overspent ? "summary-card--danger" : ""}`}>
      <div className="summary-hero">
        <span className="summary-hero-label">{overspent ? "Overspent" : savedLabel}</span>
        <span className="summary-hero-value">{fmt(Math.abs(saved))}</span>
        {!overspent && received > 0 && <span className="summary-hero-rate">Savings rate {rate}</span>}
      </div>

      <div className="summary-row-group">
        <div className="summary-row">
          <span className="summary-row-label">Received</span>
          <span className="summary-row-value">{fmt(received)}</span>
        </div>
        <div className="summary-row">
          <span className="summary-row-label">Spent</span>
          <span className="summary-row-value summary-row-value--spent">{fmt(spent)}</span>
        </div>
      </div>

      {spent === 0 && received > 0 && !overspent && (
        <div className="summary-badge">No-spend day 🎉</div>
      )}
    </div>
  );
}

import { PiggyBank, AlertTriangle } from "lucide-react";
import { fmt, fmtSigned } from "../../lib/format.js";
import { Button } from "../ui/Button.jsx";
import "./TodaySavingsCard.css";

/**
 * Compact Savings widget shown on the Today dashboard: the wallet
 * balance plus what today is doing to it — either today's automatic
 * saving so far, or the remaining uncovered shortfall with a one-tap
 * "Cover from Savings" action.
 *
 * @param {number} current - current Savings Wallet balance
 * @param {number} todayAmount - today's `received - spent` (can be negative)
 * @param {number} remainingShortfall - today's shortfall not yet covered from savings (0 if none / already fully covered)
 * @param {() => void} onUse
 * @param {() => void} onCover
 */
export function TodaySavingsCard({ current, todayAmount, remainingShortfall, onUse, onCover }) {
  const isShort = remainingShortfall > 0;
  const canCover = isShort && remainingShortfall <= current;
  const projectedSavings = todayAmount > 0 ? todayAmount : 0;

  return (
    <div className="pt-card today-savings-card pt-fade-up">
      <div className="today-savings-top">
        <span className="today-savings-label">
          <PiggyBank size={15} strokeWidth={2.4} /> Savings
        </span>
        <span className="today-savings-balance">{fmt(current)}</span>
      </div>

      {isShort ? (
        <>
          <div className="today-savings-shortfall">
            <AlertTriangle size={15} strokeWidth={2.4} />
            {fmt(remainingShortfall)} over budget
          </div>
          {canCover ? (
            <Button variant="secondary" className="pt-btn--full" onClick={onCover} type="button">
              Cover {fmt(remainingShortfall)} from Savings
            </Button>
          ) : (
            <p className="today-savings-insufficient">
              Not enough savings to cover this shortfall.
              <br />
              Available: {fmt(current)} · Needed: {fmt(remainingShortfall)}
            </p>
          )}
        </>
      ) : (
        <div className="today-savings-row">
          <span className="today-savings-today-label">Projected Savings</span>
          <span className="today-savings-today-value">{fmt(projectedSavings)}</span>
        </div>
      )}

      <Button variant="ghost" className="pt-btn--full" onClick={onUse} type="button" disabled={current <= 0}>
        Use Savings
      </Button>
    </div>
  );
}

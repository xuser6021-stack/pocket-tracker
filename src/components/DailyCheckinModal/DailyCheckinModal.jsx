import { useEffect, useMemo, useState } from "react";
import { CATEGORY_MAP, DEFAULT_CATEGORY } from "../../types/index.js";
import { fmt } from "../../lib/format.js";
import { Button } from "../ui/Button.jsx";
import "./DailyCheckinModal.css";

export function DailyCheckinModal({
  open,
  today,
  todayDay,
  allowanceEval,
  existingCheckin,
  onSaveCheckin,
  onSkipCheckin,
  onUpdateReceived,
  onDepositSavings,
  onCancel,
}) {
  const expenses = todayDay?.expenses || [];
  const spent = allowanceEval.todaySpent;
  const received = allowanceEval.todayReceived;
  const actualSaved = allowanceEval.todayActualSaved;

  const biggestExpense = useMemo(() => {
    if (expenses.length === 0) return null;
    return expenses.reduce((max, e) => (e.amount > max.amount ? e : max), expenses[0]);
  }, [expenses]);

  const [receivedDraft, setReceivedDraft] = useState(String(received || ""));
  const [withinBudget, setWithinBudget] = useState(
    existingCheckin?.withinBudget ?? !allowanceEval.overDailyLimit
  );
  const [note, setNote] = useState(existingCheckin?.note || "");
  const [saveUnspent, setSaveUnspent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReceivedDraft(String(received || ""));
    setWithinBudget(existingCheckin?.withinBudget ?? !allowanceEval.overDailyLimit);
    setNote(existingCheckin?.note || "");
    setSaveUnspent(false);
  }, [open, received, existingCheckin, allowanceEval.overDailyLimit]);

  if (!open) return null;

  const unspentCash = Math.max(0, (parseFloat(receivedDraft) || 0) - spent);

  const handleSave = () => {
    const newRec = parseFloat(receivedDraft);
    if (Number.isFinite(newRec) && newRec >= 0 && newRec !== received) {
      onUpdateReceived(today, newRec);
    }
    let extraSaved = 0;
    if (saveUnspent && unspentCash > 0) {
      onDepositSavings(unspentCash, `End-of-day check-in (${today})`);
      extraSaved = unspentCash;
    }
    onSaveCheckin(today, {
      received: Number.isFinite(newRec) ? newRec : received,
      spent,
      saved: actualSaved + extraSaved,
      biggestExpenseId: biggestExpense?.id || null,
      withinBudget,
      note: note.trim(),
    });
    onCancel();
  };

  const handleSkip = () => {
    onSkipCheckin(today);
    onCancel();
  };

  const cat = biggestExpense
    ? CATEGORY_MAP[biggestExpense.category] || CATEGORY_MAP[DEFAULT_CATEGORY]
    : null;

  return (
    <div className="pt-dialog-overlay" onClick={onCancel}>
      <div className="pt-dialog checkin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Daily Money Check-in">
        <div className="income-modal-head">
          <h3>Daily Money Check-in</h3>
          <button type="button" className="income-close-btn" onClick={onCancel} aria-label="Close">✕</button>
        </div>

        <p className="checkin-sub">A quick 30-second review to close today mindfully.</p>

        <div className="checkin-grid">
          <label className="checkin-field">
            <span>1. Received today (₹)</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              value={receivedDraft}
              onChange={(e) => setReceivedDraft(e.target.value)}
            />
          </label>

          <div className="checkin-stat-box">
            <span>2. Spent today</span>
            <strong className="text-danger">{fmt(spent)}</strong>
          </div>

          <div className="checkin-stat-box">
            <span>3. Recorded savings</span>
            <strong className="text-good">{fmt(actualSaved)}</strong>
          </div>

          <div className="checkin-stat-box">
            <span>4. Biggest expense</span>
            <strong>
              {biggestExpense ? `${cat?.icon || ""} ${fmt(biggestExpense.amount)}` : "None yet"}
            </strong>
          </div>
        </div>

        <div className="checkin-budget-row">
          <span>5. Did you stay within your budget?</span>
          <div className="checkin-pills">
            <button
              type="button"
              className={`expense-mini-pill ${withinBudget ? "is-active" : ""}`}
              onClick={() => setWithinBudget(true)}
            >
              Yes
            </button>
            <button
              type="button"
              className={`expense-mini-pill ${!withinBudget ? "is-active" : ""}`}
              onClick={() => setWithinBudget(false)}
            >
              Went over
            </button>
          </div>
        </div>

        {unspentCash > 0 && (
          <label className="checkin-save-toggle">
            <input
              type="checkbox"
              checked={saveUnspent}
              onChange={(e) => setSaveUnspent(e.target.checked)}
            />
            <span>Move remaining {fmt(unspentCash)} to Savings Wallet now</span>
          </label>
        )}

        <input
          type="text"
          className="income-note-input"
          placeholder="Quick reflection (optional, e.g. Took bus instead of bike)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="pt-dialog-actions">
          <Button variant="ghost" type="button" onClick={handleSkip}>Skip Today</Button>
          <Button type="button" onClick={handleSave}>Save Check-in</Button>
        </div>
      </div>
    </div>
  );
}

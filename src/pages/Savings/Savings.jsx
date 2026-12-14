import { useMemo, useState } from "react";
import { CalendarDays, CalendarRange } from "lucide-react";
import { SavingsSummary } from "../../components/SavingsSummary/SavingsSummary.jsx";
import { SavingsHistory } from "../../components/SavingsHistory/SavingsHistory.jsx";
import { SavingsModal } from "../../components/SavingsModal/SavingsModal.jsx";
import { StatCard } from "../../components/StatCard/StatCard.jsx";
import { fmt } from "../../lib/format.js";
import { weekDates, monthDates, todayISO } from "../../lib/dates.js";
import { calculateSavingsSummary, currentSavings, totalSaved, totalWithdrawn, savedInRange } from "../../lib/savings.js";
import "./Savings.css";

export function Savings({ savings, savingsGoal, depositSavings, withdrawSavings, undoSavingsWithdrawal, setSavingsGoal, flash }) {
  const [modalMode, setModalMode] = useState(null); // null | "deposit" | "withdrawal"
  const [goalName, setGoalName] = useState(savingsGoal?.name || "");
  const [goalTarget, setGoalTarget] = useState(savingsGoal?.target ? String(savingsGoal.target) : "");

  const current = useMemo(() => currentSavings(savings), [savings]);
  const saved = useMemo(() => totalSaved(savings), [savings]);
  const withdrawn = useMemo(() => totalWithdrawn(savings), [savings]);

  const weekDatesList = useMemo(() => weekDates(new Date()), []);
  const monthDatesList = useMemo(() => monthDates(new Date().getFullYear(), new Date().getMonth()).filter((d) => d <= todayISO()), []);

  const weekSaved = useMemo(() => savedInRange(savings, weekDatesList), [savings, weekDatesList]);
  const monthSaved = useMemo(() => savedInRange(savings, monthDatesList), [savings, monthDatesList]);
  const weekSummary = useMemo(() => calculateSavingsSummary(savings, weekDatesList), [savings, weekDatesList]);
  const monthSummary = useMemo(() => calculateSavingsSummary(savings, monthDatesList), [savings, monthDatesList]);

  const history = useMemo(() => [...savings].sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)), [savings]);

  const handleConfirm = (amount, description) => {
    const ok = modalMode === "withdrawal" ? withdrawSavings(amount, description) : depositSavings(amount, description);
    if (ok) {
      setModalMode(null);
      flash(modalMode === "withdrawal" ? "Used from savings" : "Added to savings");
    }
    return ok;
  };

  const saveGoal = () => {
    const target = Number(goalTarget);
    if (!goalName.trim() || !Number.isFinite(target) || target <= 0) {
      flash("Enter a goal name and a target above zero");
      return;
    }
    setSavingsGoal({ name: goalName.trim(), target });
    flash("Savings goal saved");
  };

  const progressPct = savingsGoal?.target ? Math.min(100, (current / savingsGoal.target) * 100) : 0;

  return (
    <div className="savings-page">
      <header className="savings-header">
        <h1 className="savings-title">Savings</h1>
      </header>

      <SavingsSummary
        current={current}
        totalSavedAmt={saved}
        totalWithdrawnAmt={withdrawn}
        onAdd={() => setModalMode("deposit")}
        onUse={() => setModalMode("withdrawal")}
      />

      <div className="stat-grid">
        <StatCard label="This Week Saved" value={fmt(weekSaved)} icon={CalendarRange} />
        <StatCard label="This Month Saved" value={fmt(monthSaved)} icon={CalendarDays} />
      </div>

      <section className="pt-card savings-section">
        <div className="savings-section-title">Savings summary</div>
        <div className="savings-summary-grid">
          <div className="savings-summary-mini">
            <span>Automatic savings (week)</span>
            <strong>{fmt(weekSummary.automaticSavings)}</strong>
          </div>
          <div className="savings-summary-mini">
            <span>Manual deposits (week)</span>
            <strong>{fmt(weekSummary.manualDeposits)}</strong>
          </div>
          <div className="savings-summary-mini">
            <span>Savings used (week)</span>
            <strong>{fmt(weekSummary.withdrawals)}</strong>
          </div>
          <div className="savings-summary-mini">
            <span>Net change (week)</span>
            <strong>{fmt(weekSummary.netChange)}</strong>
          </div>
          <div className="savings-summary-mini">
            <span>Automatic savings (month)</span>
            <strong>{fmt(monthSummary.automaticSavings)}</strong>
          </div>
          <div className="savings-summary-mini">
            <span>Manual deposits (month)</span>
            <strong>{fmt(monthSummary.manualDeposits)}</strong>
          </div>
          <div className="savings-summary-mini">
            <span>Savings used (month)</span>
            <strong>{fmt(monthSummary.withdrawals)}</strong>
          </div>
          <div className="savings-summary-mini">
            <span>Net change (month)</span>
            <strong>{fmt(monthSummary.netChange)}</strong>
          </div>
        </div>
      </section>

      <section className="pt-card savings-section">
        <div className="savings-section-title">Savings goal</div>
        <div className="savings-goal-form">
          <input className="savings-modal-reason-input" placeholder="Goal name" value={goalName} onChange={(e) => setGoalName(e.target.value)} />
          <input className="savings-modal-reason-input" type="number" min="1" placeholder="Target amount" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} />
          <button className="pt-btn pt-btn--primary" type="button" onClick={saveGoal}>Save goal</button>
        </div>
        {savingsGoal && (
          <div className="savings-goal-progress">
            <div className="savings-goal-header">
              <strong>{savingsGoal.name}</strong>
              <span>{fmt(current)} / {fmt(savingsGoal.target)}</span>
            </div>
            <div className="savings-goal-bar"><span style={{ width: `${progressPct}%` }} /></div>
            <small>{progressPct.toFixed(0)}%</small>
          </div>
        )}
      </section>

      <section className="pt-card savings-section">
        <div className="savings-section-title">Savings History</div>
        <SavingsHistory transactions={history} onUndo={undoSavingsWithdrawal} />
      </section>

      <SavingsModal
        mode={modalMode || "deposit"}
        open={!!modalMode}
        available={current}
        onConfirm={handleConfirm}
        onCancel={() => setModalMode(null)}
      />
    </div>
  );
}

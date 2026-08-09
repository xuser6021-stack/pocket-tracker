import { useMemo, useState } from "react";
import { greeting } from "../../lib/dates.js";
import { daySpent } from "../../lib/calculations.js";
import { fmt } from "../../lib/format.js";
import { calculateAutomaticSavings, calculateDailyRemaining, calculateShortfall, currentSavings, coveredForDay } from "../../lib/savings.js";
import { SummaryCard } from "../../components/SummaryCard/SummaryCard.jsx";
import { TodaySavingsCard } from "../../components/TodaySavingsCard/TodaySavingsCard.jsx";
import { SavingsModal } from "../../components/SavingsModal/SavingsModal.jsx";
import { ExpenseForm } from "../../components/ExpenseForm/ExpenseForm.jsx";
import { ExpenseList } from "../../components/ExpenseList/ExpenseList.jsx";
import { Button } from "../../components/ui/Button.jsx";
import "./Today.css";

const QUICK_AMOUNTS = [50, 100, 150, 200, 500];

export function Today({
  todayDay,
  today,
  startDay,
  setReceived,
  addExpense,
  updateExpense,
  deleteExpense,
  savings,
  withdrawSavings,
  coverShortfall,
  flash,
}) {
  const [startAmount, setStartAmount] = useState("");
  const [editingReceived, setEditingReceived] = useState(false);
  const [receivedInput, setReceivedInput] = useState("");
  const [useSavingsOpen, setUseSavingsOpen] = useState(false);

  const spent = useMemo(() => daySpent(todayDay), [todayDay]);
  const remaining = useMemo(() => calculateDailyRemaining(todayDay), [todayDay]);
  const projectedSavings = useMemo(() => calculateAutomaticSavings(todayDay), [todayDay]);
  // Today's record is auto-created empty (received 0, no expenses) the
  // moment the date rolls over, so "no record yet" is no longer the right
  // signal for the start-of-day prompt — an untouched fresh day is.
  const isFreshDay = !todayDay || (todayDay.received === 0 && todayDay.expenses.length === 0);

  const savingsBalance = useMemo(() => currentSavings(savings), [savings]);
  const shortfall = useMemo(() => calculateShortfall(todayDay), [todayDay]);
  const covered = useMemo(() => coveredForDay(savings, today), [savings, today]);
  const remainingShortfall = Math.max(shortfall - covered, 0);

  const handleStart = (value) => {
    const v = typeof value === "number" ? value : parseFloat(startAmount);
    if (!v || v <= 0) { flash("Enter a valid amount"); return; }
    startDay(today, v);
    setStartAmount("");
  };

  const saveReceived = () => {
    const v = parseFloat(receivedInput);
    if (!v || v <= 0) { flash("Enter a valid amount"); return; }
    setReceived(today, v);
    setEditingReceived(false);
  };

  const handleCoverShortfall = () => {
    const ok = coverShortfall(today, remainingShortfall);
    flash(ok ? "Covered from savings" : "Not enough savings for that");
  };

  const handleUseSavings = (amount, description) => {
    const ok = withdrawSavings(amount, description);
    if (ok) {
      setUseSavingsOpen(false);
      flash("Used from savings");
    }
    return ok;
  };

  return (
    <div className="today-page">
      <header className="today-header">
        <div>
          <h1 className="today-title">Pocket Tracker</h1>
          <p className="today-date">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <span className="today-greeting">{greeting()}</span>
      </header>

      {isFreshDay ? (
        <div className="pt-card start-day-card pt-fade-up">
          <p className="start-day-prompt">How much pocket money did you receive today?</p>
          <div className="start-day-input-row">
            <span className="start-day-prefix">₹</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              placeholder="200"
              value={startAmount}
              onChange={(e) => setStartAmount(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleStart()}
              aria-label="Amount received today"
              className="start-day-input"
              autoFocus
            />
          </div>
          <div className="quick-amounts">
            {QUICK_AMOUNTS.map((a) => (
              <button key={a} className="quick-amount-chip" onClick={() => handleStart(a)}>{fmt(a)}</button>
            ))}
          </div>
          <Button className="pt-btn--full" size="lg" onClick={() => handleStart()}>Start Today</Button>
        </div>
      ) : (
        <>
          <SummaryCard received={todayDay.received} spent={spent} saved={remaining} isToday />

          <TodaySavingsCard
            current={savingsBalance}
            todayAmount={projectedSavings}
            remainingShortfall={remainingShortfall}
            onUse={() => setUseSavingsOpen(true)}
            onCover={handleCoverShortfall}
          />

          <div className="today-received-edit">
            {editingReceived ? (
              <div className="received-edit-row">
                <span className="start-day-prefix">₹</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={receivedInput}
                  onChange={(e) => setReceivedInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveReceived()}
                  className="received-edit-input"
                  autoFocus
                />
                <Button size="sm" onClick={saveReceived}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingReceived(false)}>Cancel</Button>
              </div>
            ) : (
              <button
                className="edit-received-link"
                onClick={() => { setReceivedInput(String(todayDay.received)); setEditingReceived(true); }}
              >
                Edit today's received amount
              </button>
            )}
          </div>

          <section className="pt-card today-section">
            <div className="today-section-title">Add Expense</div>
            <ExpenseForm onSubmit={(values) => addExpense(today, values)} />
          </section>

          <section className="pt-card today-section">
            <ExpenseList
              expenses={todayDay.expenses}
              onEdit={(id, patch) => updateExpense(today, id, patch)}
              onDelete={(id) => deleteExpense(today, id)}
            />
          </section>
        </>
      )}

      <SavingsModal
        mode="withdrawal"
        open={useSavingsOpen}
        available={savingsBalance}
        onConfirm={handleUseSavings}
        onCancel={() => setUseSavingsOpen(false)}
      />
    </div>
  );
}

import { useMemo, useRef, useState } from "react";
import { Plus, ArrowLeftRight, PiggyBank, Sparkles, TrendingDown, AlertTriangle } from "lucide-react";
import { greeting, todayISO, weekDates } from "../../lib/dates.js";
import { aggregate, daySpent } from "../../lib/calculations.js";
import { fmt, fmtPct } from "../../lib/format.js";
import { calculateDailyRemaining, calculateShortfall, coveredForDay } from "../../lib/savings.js";
import { evaluateBudgets } from "../../lib/budgets.js";
import { goalProgress, summarizeHappinessGoals } from "../../lib/happiness.js";
import { ExpenseForm } from "../../components/ExpenseForm/ExpenseForm.jsx";
import { ExpenseList } from "../../components/ExpenseList/ExpenseList.jsx";
import { Button } from "../../components/ui/Button.jsx";
import "./Today.css";

export function Today({
  days,
  todayDay,
  today,
  walletStates,
  happinessGoals,
  budgets,
  savings,
  addExpense,
  updateExpense,
  deleteExpense,
  coverShortfall,
  onOpenIncome,
  onOpenTransfer,
  onOpenSavingsDeposit,
  onNavigate,
  flash,
}) {
  const expenseSectionRef = useRef(null);
  const [showExpenseForm, setShowExpenseForm] = useState(true);

  const spent = useMemo(() => daySpent(todayDay), [todayDay]);
  const received = todayDay?.received || 0;
  const remaining = useMemo(() => calculateDailyRemaining(todayDay), [todayDay]);

  const weekList = useMemo(() => weekDates(new Date()).filter((d) => d <= todayISO()), []);
  const weekTotals = useMemo(() => aggregate(days, weekList), [days, weekList]);

  const goalSummary = useMemo(() => summarizeHappinessGoals(happinessGoals), [happinessGoals]);
  const topGoal = goalSummary.active[0] || null;
  const topGoalProg = topGoal ? goalProgress(topGoal) : null;

  const budgetEval = useMemo(() => evaluateBudgets(days, budgets), [days, budgets]);

  const shortfall = useMemo(() => calculateShortfall(todayDay), [todayDay]);
  const covered = useMemo(() => coveredForDay(savings, today), [savings, today]);
  const remainingShortfall = Math.max(shortfall - covered, 0);

  const scrollToExpense = () => {
    setShowExpenseForm(true);
    setTimeout(() => expenseSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };

  return (
    <div className="today-page">
      <header className="today-header">
        <div>
          <h1 className="today-title">Pocket Tracker <span className="today-year-pill">2027</span></h1>
          <p className="today-date">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
        <span className="today-greeting">{greeting()}</span>
      </header>

      {/* 1. Hero: Available Money + Today's Remaining Allowance */}
      <section className="pt-card hero-card pt-fade-up">
        <div className="hero-top">
          <div>
            <span className="hero-label">Available Money</span>
            <strong className="hero-value">{fmt(walletStates.availableMoney)}</strong>
            <span className="hero-sub">
              🎓 {fmt(walletStates.wallets.college.balance)} Essentials · ✨ {fmt(walletStates.wallets.enjoyment.balance)} Enjoyment
            </span>
          </div>
          <div className="hero-today-badge">
            <span>Today Left</span>
            <strong className={remaining < 0 ? "text-danger" : "text-good"}>{fmt(remaining)}</strong>
          </div>
        </div>

        <div className="hero-metrics-row">
          <div>
            <span>Today Income</span>
            <strong>{fmt(received)}</strong>
          </div>
          <div>
            <span>Today Spent</span>
            <strong className="text-danger">{fmt(spent)}</strong>
          </div>
          <div>
            <span>Confirmed Savings</span>
            <strong className="text-good">{fmt(walletStates.confirmedSavings)}</strong>
          </div>
        </div>

        {remainingShortfall > 0 && walletStates.confirmedSavings > 0 && (
          <div className="hero-shortfall-bar">
            <span>Today overspent by {fmt(remainingShortfall)}</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const ok = coverShortfall(today, Math.min(remainingShortfall, walletStates.confirmedSavings));
                flash(ok ? "Covered from savings" : "Not enough savings");
              }}
            >
              Cover from Savings
            </Button>
          </div>
        )}
      </section>

      {/* 2. Quick Actions */}
      <section className="quick-actions" aria-label="Quick Actions">
        <button type="button" className="quick-action-btn is-primary" onClick={onOpenIncome}>
          <Plus size={16} />
          <span>Income</span>
        </button>
        <button type="button" className="quick-action-btn" onClick={scrollToExpense}>
          <TrendingDown size={16} />
          <span>Expense</span>
        </button>
        <button type="button" className="quick-action-btn" onClick={() => onOpenTransfer("college", "savings")}>
          <ArrowLeftRight size={16} />
          <span>Transfer</span>
        </button>
        <button type="button" className="quick-action-btn" onClick={onOpenSavingsDeposit}>
          <PiggyBank size={16} />
          <span>Save</span>
        </button>
        <button type="button" className="quick-action-btn" onClick={() => onNavigate("happiness")}>
          <Sparkles size={16} />
          <span>Goal</span>
        </button>
      </section>

      {/* 3. Budget Warnings (non-blocking) */}
      {budgetEval.alerts.length > 0 && (
        <section className="pt-card budget-alert-card">
          <div className="budget-alert-head">
            <AlertTriangle size={16} />
            <strong>Budget Reminder</strong>
            <button type="button" className="wallet-link-btn" onClick={() => onNavigate("pockets", "budgets")}>Manage</button>
          </div>
          {budgetEval.alerts.slice(0, 2).map((a) => (
            <div key={a.id} className="budget-alert-row">
              <span>{a.label} ({a.scope})</span>
              <strong>{fmt(a.spent)} / {fmt(a.limit)} ({fmtPct(a.pct)})</strong>
            </div>
          ))}
        </section>
      )}

      {/* 4. Happiness Fund & Weekly Overview Row */}
      <div className="home-duo-grid">
        <button type="button" className="pt-card home-mini-card" onClick={() => onNavigate("happiness")}>
          <div className="home-mini-head">
            <span>🌟 Happiness Fund</span>
            <strong>{fmt(walletStates.happinessBalance)}</strong>
          </div>
          {topGoal && topGoalProg ? (
            <>
              <div className="home-mini-sub">{topGoal.icon} {topGoal.name} · {fmtPct(topGoalProg.pct)}</div>
              <div className="wallet-progress-track">
                <div className="wallet-progress-fill" style={{ width: `${topGoalProg.pct}%`, background: topGoal.color }} />
              </div>
            </>
          ) : (
            <div className="home-mini-sub">Tap to create a dream goal →</div>
          )}
        </button>

        <button type="button" className="pt-card home-mini-card" onClick={() => onNavigate("insights", "week")}>
          <div className="home-mini-head">
            <span>📊 This Week</span>
            <strong>{fmt(weekTotals.spent)}</strong>
          </div>
          <div className="home-mini-sub">
            Received {fmt(weekTotals.received)} · {weekTotals.activeDays} active days
          </div>
          <div className="home-mini-link">View Weekly Review →</div>
        </button>
      </div>

      {/* 5. One-Handed Expense Entry */}
      <section ref={expenseSectionRef} className="pt-card today-section">
        <div className="today-section-head">
          <div className="today-section-title">Quick Expense</div>
          <button type="button" className="wallet-link-btn" onClick={() => setShowExpenseForm((v) => !v)}>
            {showExpenseForm ? "Hide" : "Show"}
          </button>
        </div>
        {showExpenseForm && (
          <ExpenseForm
            onSubmit={(values) => {
              addExpense(today, values);
              flash("Expense recorded");
            }}
          />
        )}
      </section>

      {/* 6. Today's Expenses */}
      <section className="pt-card today-section">
        <ExpenseList
          expenses={todayDay?.expenses || []}
          onEdit={(id, patch) => updateExpense(today, id, patch)}
          onDelete={(id) => deleteExpense(today, id)}
        />
      </section>
    </div>
  );
}

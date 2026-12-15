import { useMemo, useRef, useState } from "react";
import { Plus, ArrowLeftRight, PiggyBank, Sparkles, TrendingDown, AlertTriangle, ClipboardCheck } from "lucide-react";
import { DAY_MODES } from "../../types/index.js";
import { greeting, todayISO, weekDates } from "../../lib/dates.js";
import { aggregate, daySpent } from "../../lib/calculations.js";
import { fmt, fmtPct } from "../../lib/format.js";
import { calculateDailyRemaining, calculateShortfall, coveredForDay } from "../../lib/savings.js";
import { evaluateBudgets } from "../../lib/budgets.js";
import { goalProgress, summarizeHappinessGoals } from "../../lib/happiness.js";
import { evaluateAllowanceDay, evaluateSmartWarnings } from "../../lib/studentPlanner.js";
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
  allowancePlan,
  transportSettings,
  yearlyTargets,
  checkins,
  onboardingDismissed,
  addIncome,
  addExpense,
  updateExpense,
  deleteExpense,
  coverShortfall,
  setDayMode,
  onDismissOnboarding,
  onOpenIncome,
  onOpenTransfer,
  onOpenSavingsDeposit,
  onOpenCheckin,
  onCreateDefaultGoal,
  onNavigate,
  flash,
}) {
  const expenseSectionRef = useRef(null);
  const [showExpenseForm, setShowExpenseForm] = useState(true);

  const spent = useMemo(() => daySpent(todayDay), [todayDay]);
  const received = todayDay?.received || 0;
  const remaining = useMemo(() => calculateDailyRemaining(todayDay), [todayDay]);

  const allowanceEval = useMemo(
    () => evaluateAllowanceDay(days, savings, allowancePlan, today),
    [days, savings, allowancePlan, today]
  );

  const smartWarnings = useMemo(
    () =>
      evaluateSmartWarnings({
        days,
        savings,
        allowancePlan,
        transportSettings,
        yearlyTargets,
        todayIso: today,
      }),
    [days, savings, allowancePlan, transportSettings, yearlyTargets, today]
  );

  const weekList = useMemo(() => weekDates(new Date()).filter((d) => d <= todayISO()), []);
  const weekTotals = useMemo(() => aggregate(days, weekList), [days, weekList]);

  const goalSummary = useMemo(() => summarizeHappinessGoals(happinessGoals), [happinessGoals]);
  const topGoal = goalSummary.active[0] || null;
  const topGoalProg = topGoal ? goalProgress(topGoal) : null;

  const budgetEval = useMemo(() => evaluateBudgets(days, budgets), [days, budgets]);

  const shortfall = useMemo(() => calculateShortfall(todayDay), [todayDay]);
  const covered = useMemo(() => coveredForDay(savings, today), [savings, today]);
  const remainingShortfall = Math.max(shortfall - covered, 0);

  const todayCheckin = checkins?.[today];
  const isFirstTimeUser =
    !onboardingDismissed &&
    Object.keys(days).length <= 1 &&
    received === 0 &&
    (todayDay?.expenses?.length || 0) === 0;

  const scrollToExpense = () => {
    setShowExpenseForm(true);
    setTimeout(() => expenseSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };

  const logPlannedAllowance = () => {
    const amt = allowanceEval.plannedAllowance;
    if (!(amt > 0)) return;
    const limit = allowanceEval.dailyLimit;
    const toSave = Math.max(0, amt - limit);
    addIncome(today, {
      amount: amt,
      source: "college_day",
      note: "College-day allowance",
      allocations: {
        college: Math.min(amt, limit || amt),
        enjoyment: 0,
        savings: toSave,
        happiness: 0,
      },
    });
    flash(`Logged ${fmt(amt)} allowance (${fmt(toSave)} to Savings)`);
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

      {/* First-time user onboarding */}
      {isFirstTimeUser && (
        <section className="pt-card onboarding-card pt-fade-up">
          <div className="onboarding-head">
            <strong>Welcome to your Student Finance Coach</strong>
            <button type="button" className="wallet-link-btn" onClick={onDismissOnboarding}>Dismiss</button>
          </div>
          <p>
            Start with a simple plan: log income only on days you receive it, stay under your daily limit ({fmt(allowanceEval.dailyLimit)}), and build your first ₹10,000 savings goal.
          </p>
          <div className="onboarding-actions">
            {allowanceEval.isCollegeDay && allowanceEval.plannedAllowance > 0 && (
              <Button size="sm" onClick={logPlannedAllowance}>
                Log {fmt(allowanceEval.plannedAllowance)} Allowance
              </Button>
            )}
            {happinessGoals.length === 0 && (
              <Button size="sm" variant="secondary" onClick={onCreateDefaultGoal}>
                Start ₹10,000 Goal
              </Button>
            )}
          </div>
        </section>
      )}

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

      {/* Smart Student Allowance Planner */}
      <section className="pt-card planner-card">
        <div className="planner-head">
          <div>
            <span className="today-section-title">Daily Allowance Plan</span>
            <div className="planner-mode-pills">
              {DAY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`expense-mini-pill ${allowanceEval.mode === m.id ? "is-active" : ""}`}
                  onClick={() => setDayMode(today, m.id)}
                >
                  {m.icon} {m.label}
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="wallet-link-btn" onClick={() => onNavigate("pockets", "assistant")}>
            Configure
          </button>
        </div>

        <div className="planner-metrics">
          <div>
            <span>Spending Limit</span>
            <strong>{allowanceEval.dailyLimit > 0 ? fmt(allowanceEval.dailyLimit) : "Not set"}</strong>
          </div>
          <div>
            <span>Limit Remaining</span>
            <strong className={allowanceEval.overDailyLimit ? "text-danger" : "text-good"}>
              {allowanceEval.remainingSpendingBalance !== null ? fmt(allowanceEval.remainingSpendingBalance) : "—"}
            </strong>
          </div>
          <div>
            <span>Planned Save</span>
            <strong>{fmt(allowanceEval.suggestedDailySavings)}</strong>
          </div>
          <div>
            <span>Actual Saved</span>
            <strong className="text-good">{fmt(allowanceEval.todayActualSaved)}</strong>
          </div>
        </div>

        {allowanceEval.isCollegeDay && received === 0 && allowanceEval.plannedAllowance > 0 && (
          <div className="planner-cta">
            <span>Did you receive today's {fmt(allowanceEval.plannedAllowance)} college allowance?</span>
            <Button size="sm" variant="secondary" onClick={logPlannedAllowance}>
              Log {fmt(allowanceEval.plannedAllowance)}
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

      {/* 3. Smart Spending Warnings & Budget Reminders */}
      {(smartWarnings.length > 0 || budgetEval.alerts.length > 0) && (
        <section className="pt-card budget-alert-card">
          <div className="budget-alert-head">
            <AlertTriangle size={16} />
            <strong>Smart Spending Coach</strong>
            <button type="button" className="wallet-link-btn" onClick={() => onNavigate("pockets", "budgets")}>Budgets</button>
          </div>
          {smartWarnings.slice(0, 2).map((w) => (
            <div key={w.id} className="smart-warning-row">
              <strong>{w.title}</strong>
              <span>{w.message}</span>
            </div>
          ))}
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
            <div className="home-mini-sub">Tap to create a ₹10,000 goal →</div>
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

      {/* Daily Money Check-in Strip */}
      <section className="pt-card checkin-strip">
        <div className="checkin-strip-left">
          <ClipboardCheck size={18} className="text-good" />
          <div>
            <strong>Daily Money Check-in</strong>
            <span>
              {todayCheckin && !todayCheckin.skipped
                ? "Completed for today — tap to edit"
                : todayCheckin?.skipped
                  ? "Skipped today — tap anytime to review"
                  : "Wrap up today: income, spent, saved & budget check"}
            </span>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={onOpenCheckin}>
          {todayCheckin && !todayCheckin.skipped ? "Edit" : "Check In"}
        </Button>
      </section>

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

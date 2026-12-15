import { useEffect, useMemo, useState } from "react";
import { useAppData } from "./lib/useAppData.js";
import { useTheme } from "./lib/useTheme.js";
import { evaluateAllowanceDay } from "./lib/studentPlanner.js";
import { useToast, Toast } from "./components/ui/Toast.jsx";
import { BottomNav } from "./components/BottomNav/BottomNav.jsx";
import { IncomeModal } from "./components/IncomeModal/IncomeModal.jsx";
import { TransferModal } from "./components/TransferModal/TransferModal.jsx";
import { SavingsModal } from "./components/SavingsModal/SavingsModal.jsx";
import { DailyCheckinModal } from "./components/DailyCheckinModal/DailyCheckinModal.jsx";
import { Today } from "./pages/Today/Today.jsx";
import { Pockets } from "./pages/Pockets/Pockets.jsx";
import { Happiness } from "./pages/Happiness/Happiness.jsx";
import { Insights } from "./pages/Insights/Insights.jsx";
import { More } from "./pages/More/More.jsx";
import "./App.css";

export default function App() {
  const [tab, setTab] = useState("today");
  const [pocketsSubtab, setPocketsSubtab] = useState("wallets");
  const [insightsSubtab, setInsightsSubtab] = useState("week");
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());

  const [incomeOpen, setIncomeOpen] = useState(false);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [transferState, setTransferState] = useState({ open: false, from: "college", to: "savings" });
  const [savingsModalMode, setSavingsModalMode] = useState(null); // null | "deposit" | "withdrawal"

  const appData = useAppData();
  const theme = useTheme();
  const { message, flash } = useToast();

  useEffect(() => {
    if (appData.saveError) {
      flash("Couldn't save — check your browser storage settings");
    }
  }, [appData.saveError, flash]);

  const allowanceEval = useMemo(
    () => evaluateAllowanceDay(appData.days, appData.savings, appData.allowancePlan, appData.today),
    [appData.days, appData.savings, appData.allowancePlan, appData.today]
  );

  const navigateTo = (nextTab, sub) => {
    if (nextTab === "pockets" && sub) setPocketsSubtab(sub);
    if (nextTab === "insights" && sub) setInsightsSubtab(sub);
    setTab(nextTab);
  };

  const handleCreateDefaultGoal = () => {
    appData.createHappinessGoal({
      name: "First ₹10,000 Savings Goal",
      icon: "🛡️",
      color: "#22c55e",
      targetAmount: 10000,
      priority: "high",
      description: "First milestone toward student financial independence",
    });
    appData.dismissOnboarding();
    flash("Started ₹10,000 Savings Goal!");
    setTab("happiness");
  };

  return (
    <div className="app-shell">
      <div className="app-container">
        {tab === "today" && (
          <Today
            days={appData.days}
            todayDay={appData.todayDay}
            today={appData.today}
            walletStates={appData.walletStates}
            happinessGoals={appData.happinessGoals}
            budgets={appData.budgets}
            savings={appData.savings}
            allowancePlan={appData.allowancePlan}
            transportSettings={appData.transportSettings}
            yearlyTargets={appData.yearlyTargets}
            checkins={appData.checkins}
            onboardingDismissed={appData.onboardingDismissed}
            addIncome={appData.addIncome}
            addExpense={appData.addExpense}
            updateExpense={appData.updateExpense}
            deleteExpense={appData.deleteExpense}
            coverShortfall={appData.coverShortfall}
            setDayMode={appData.setDayMode}
            onDismissOnboarding={appData.dismissOnboarding}
            onOpenIncome={() => setIncomeOpen(true)}
            onOpenTransfer={(from, to) => setTransferState({ open: true, from, to })}
            onOpenSavingsDeposit={() => setSavingsModalMode("deposit")}
            onOpenCheckin={() => setCheckinOpen(true)}
            onCreateDefaultGoal={handleCreateDefaultGoal}
            onNavigate={navigateTo}
            flash={flash}
          />
        )}

        {tab === "pockets" && (
          <Pockets
            key={pocketsSubtab}
            initialSubtab={pocketsSubtab}
            days={appData.days}
            savings={appData.savings}
            walletStates={appData.walletStates}
            budgets={appData.budgets}
            transportSettings={appData.transportSettings}
            noSpendChallenge={appData.noSpendChallenge}
            allowancePlan={appData.allowancePlan}
            onOpenTransfer={(from, to) => setTransferState({ open: true, from, to })}
            onOpenDepositSavings={() => setSavingsModalMode("deposit")}
            onOpenWithdrawSavings={() => setSavingsModalMode("withdrawal")}
            onUpdateBudgets={appData.updateBudgets}
            onUpdateTransportSettings={appData.updateTransportSettings}
            onUpdateNoSpendChallenge={appData.updateNoSpendChallenge}
            onUpdateAllowancePlan={appData.updateAllowancePlan}
            flash={flash}
          />
        )}

        {tab === "happiness" && (
          <Happiness
            goals={appData.happinessGoals}
            days={appData.days}
            savings={appData.savings}
            walletStates={appData.walletStates}
            onCreateGoal={appData.createHappinessGoal}
            onUpdateGoal={appData.updateHappinessGoal}
            onDeleteGoal={appData.deleteHappinessGoal}
            onContributeGoal={appData.contributeToGoal}
            onWithdrawGoal={appData.withdrawFromGoal}
            flash={flash}
          />
        )}

        {tab === "insights" && (
          <Insights
            key={insightsSubtab}
            initialSubtab={insightsSubtab}
            days={appData.days}
            savings={appData.savings}
            happinessGoals={appData.happinessGoals}
            yearlyTargets={appData.yearlyTargets}
            today={appData.today}
            weekAnchor={weekAnchor}
            onWeekAnchorChange={setWeekAnchor}
            onInspectWeek={(d) => setWeekAnchor(d)}
            addExpense={appData.addExpense}
            updateExpense={appData.updateExpense}
            deleteExpense={appData.deleteExpense}
            onSetYearlyTarget={appData.setYearlyTarget}
            flash={flash}
          />
        )}

        {tab === "more" && (
          <More
            days={appData.days}
            data={appData.data}
            restoreBackup={appData.restoreBackup}
            clearAll={appData.clearAll}
            theme={theme}
            flash={flash}
          />
        )}
      </div>

      <BottomNav tab={tab} onChange={setTab} />

      <IncomeModal
        open={incomeOpen}
        onCancel={() => setIncomeOpen(false)}
        onConfirm={(values) => {
          const ok = appData.addIncome(appData.today, values);
          if (ok) {
            setIncomeOpen(false);
            flash("Income added & allocated");
          }
        }}
      />

      <TransferModal
        open={transferState.open}
        walletStates={appData.walletStates}
        initialFrom={transferState.from}
        initialTo={transferState.to}
        onCancel={() => setTransferState((s) => ({ ...s, open: false }))}
        onConfirm={(values) => {
          const res = appData.transferBetweenWallets(values);
          if (res.ok) {
            setTransferState((s) => ({ ...s, open: false }));
            flash("Money moved between pockets");
          }
          return res;
        }}
      />

      <SavingsModal
        mode={savingsModalMode || "deposit"}
        open={!!savingsModalMode}
        available={appData.walletStates.confirmedSavings}
        onCancel={() => setSavingsModalMode(null)}
        onConfirm={(amount, description) => {
          const ok =
            savingsModalMode === "withdrawal"
              ? appData.withdrawSavings(amount, description)
              : appData.depositSavings(amount, description);
          if (ok) {
            setSavingsModalMode(null);
            flash(savingsModalMode === "withdrawal" ? "Used from savings" : "Added to savings");
          }
          return ok;
        }}
      />

      <DailyCheckinModal
        open={checkinOpen}
        today={appData.today}
        todayDay={appData.todayDay}
        allowanceEval={allowanceEval}
        existingCheckin={appData.checkins?.[appData.today]}
        onSaveCheckin={(iso, entry) => {
          appData.saveCheckin(iso, entry);
          flash("Daily check-in saved!");
        }}
        onSkipCheckin={(iso) => {
          appData.skipCheckin(iso);
          flash("Check-in skipped for today");
        }}
        onUpdateReceived={appData.setReceived}
        onDepositSavings={appData.depositSavings}
        onCancel={() => setCheckinOpen(false)}
      />

      <Toast message={message} />
    </div>
  );
}

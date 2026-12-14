import { useEffect, useState } from "react";
import { useAppData } from "./lib/useAppData.js";
import { useTheme } from "./lib/useTheme.js";
import { useToast, Toast } from "./components/ui/Toast.jsx";
import { BottomNav } from "./components/BottomNav/BottomNav.jsx";
import { IncomeModal } from "./components/IncomeModal/IncomeModal.jsx";
import { TransferModal } from "./components/TransferModal/TransferModal.jsx";
import { SavingsModal } from "./components/SavingsModal/SavingsModal.jsx";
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

  const navigateTo = (nextTab, sub) => {
    if (nextTab === "pockets" && sub) setPocketsSubtab(sub);
    if (nextTab === "insights" && sub) setInsightsSubtab(sub);
    setTab(nextTab);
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
            addExpense={appData.addExpense}
            updateExpense={appData.updateExpense}
            deleteExpense={appData.deleteExpense}
            coverShortfall={appData.coverShortfall}
            onOpenIncome={() => setIncomeOpen(true)}
            onOpenTransfer={(from, to) => setTransferState({ open: true, from, to })}
            onOpenSavingsDeposit={() => setSavingsModalMode("deposit")}
            onNavigate={navigateTo}
            flash={flash}
          />
        )}

        {tab === "pockets" && (
          <Pockets
            key={pocketsSubtab}
            initialSubtab={pocketsSubtab}
            days={appData.days}
            walletStates={appData.walletStates}
            budgets={appData.budgets}
            transportSettings={appData.transportSettings}
            noSpendChallenge={appData.noSpendChallenge}
            onOpenTransfer={(from, to) => setTransferState({ open: true, from, to })}
            onOpenDepositSavings={() => setSavingsModalMode("deposit")}
            onOpenWithdrawSavings={() => setSavingsModalMode("withdrawal")}
            onUpdateBudgets={appData.updateBudgets}
            onUpdateTransportSettings={appData.updateTransportSettings}
            onUpdateNoSpendChallenge={appData.updateNoSpendChallenge}
            flash={flash}
          />
        )}

        {tab === "happiness" && (
          <Happiness
            goals={appData.happinessGoals}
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

      <Toast message={message} />
    </div>
  );
}

import { useEffect, useState } from "react";
import { useAppData } from "./lib/useAppData.js";
import { useTheme } from "./lib/useTheme.js";
import { useToast, Toast } from "./components/ui/Toast.jsx";
import { BottomNav } from "./components/BottomNav/BottomNav.jsx";
import { Today } from "./pages/Today/Today.jsx";
import { Week } from "./pages/Week/Week.jsx";
import { Month } from "./pages/Month/Month.jsx";
import { CalendarPage } from "./pages/Calendar/CalendarPage.jsx";
import { Savings } from "./pages/Savings/Savings.jsx";
import { More } from "./pages/More/More.jsx";
import "./App.css";

export default function App() {
  const [tab, setTab] = useState("today");
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const appData = useAppData();
  const theme = useTheme();
  const { message, flash } = useToast();

  useEffect(() => {
    if (appData.saveError) {
      flash("Couldn't save — check your browser storage settings");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appData.saveError]);

  const goToWeek = (anchorDate) => {
    setWeekAnchor(anchorDate);
    setTab("week");
  };

  return (
    <div className="app-shell">
      <div className="app-container">
        {tab === "today" && (
          <Today
            todayDay={appData.todayDay}
            today={appData.today}
            startDay={appData.startDay}
            setReceived={appData.setReceived}
            addExpense={appData.addExpense}
            updateExpense={appData.updateExpense}
            deleteExpense={appData.deleteExpense}
            savings={appData.savings}
            withdrawSavings={appData.withdrawSavings}
            coverShortfall={appData.coverShortfall}
            flash={flash}
          />
        )}
        {tab === "week" && (
          <Week days={appData.days} savings={appData.savings} anchor={weekAnchor} onAnchorChange={setWeekAnchor} />
        )}
        {tab === "month" && (
          <Month days={appData.days} onInspectWeek={goToWeek} />
        )}
        {tab === "calendar" && (
          <CalendarPage
            days={appData.days}
            today={appData.today}
            addExpense={appData.addExpense}
            updateExpense={appData.updateExpense}
            deleteExpense={appData.deleteExpense}
          />
        )}
        {tab === "savings" && (
          <Savings
            savings={appData.savings}
            savingsGoal={appData.savingsGoal}
            depositSavings={appData.depositSavings}
            withdrawSavings={appData.withdrawSavings}
            undoSavingsWithdrawal={appData.undoSavingsWithdrawal}
            setSavingsGoal={appData.setSavingsGoal}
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
      <Toast message={message} />
    </div>
  );
}

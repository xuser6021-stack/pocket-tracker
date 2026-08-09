import { useMemo, useState } from "react";
import { CalendarDays, CalendarRange } from "lucide-react";
import { SavingsSummary } from "../../components/SavingsSummary/SavingsSummary.jsx";
import { SavingsHistory } from "../../components/SavingsHistory/SavingsHistory.jsx";
import { SavingsModal } from "../../components/SavingsModal/SavingsModal.jsx";
import { StatCard } from "../../components/StatCard/StatCard.jsx";
import { fmt } from "../../lib/format.js";
import { weekDates, monthDates, todayISO } from "../../lib/dates.js";
import { currentSavings, totalSaved, totalWithdrawn, savedInRange } from "../../lib/savings.js";
import "./Savings.css";

export function Savings({ savings, depositSavings, withdrawSavings, flash }) {
  const [modalMode, setModalMode] = useState(null); // null | "deposit" | "withdrawal"

  const current = useMemo(() => currentSavings(savings), [savings]);
  const saved = useMemo(() => totalSaved(savings), [savings]);
  const withdrawn = useMemo(() => totalWithdrawn(savings), [savings]);

  const weekSaved = useMemo(() => savedInRange(savings, weekDates(new Date())), [savings]);
  const monthSaved = useMemo(() => {
    const now = new Date();
    return savedInRange(savings, monthDates(now.getFullYear(), now.getMonth()).filter((d) => d <= todayISO()));
  }, [savings]);

  const history = useMemo(
    () => [...savings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [savings]
  );

  const handleConfirm = (amount, description) => {
    const ok = modalMode === "withdrawal" ? withdrawSavings(amount, description) : depositSavings(amount, description);
    if (ok) {
      setModalMode(null);
      flash(modalMode === "withdrawal" ? "Used from savings" : "Added to savings");
    }
    return ok;
  };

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
        <div className="savings-section-title">Savings History</div>
        <SavingsHistory transactions={history} />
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

import { useState } from "react";
import { Week } from "../Week/Week.jsx";
import { Month } from "../Month/Month.jsx";
import { CalendarPage } from "../Calendar/CalendarPage.jsx";
import { YearJourney } from "../YearJourney/YearJourney.jsx";
import "./Insights.css";

const INSIGHT_TABS = [
  { id: "week", label: "Week Review" },
  { id: "month", label: "Month" },
  { id: "calendar", label: "Calendar" },
  { id: "2027", label: "2027 Journey" },
];

export function Insights({
  initialSubtab = "week",
  days,
  savings,
  happinessGoals,
  yearlyTargets,
  today,
  weekAnchor,
  onWeekAnchorChange,
  onInspectWeek,
  addExpense,
  updateExpense,
  deleteExpense,
  onSetYearlyTarget,
  flash,
}) {
  const [subtab, setSubtab] = useState(initialSubtab);

  return (
    <div className="insights-hub">
      <div className="pockets-subtabs" role="tablist">
        {INSIGHT_TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={subtab === t.id}
            className={`pockets-subtab ${subtab === t.id ? "is-active" : ""}`}
            onClick={() => setSubtab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subtab === "week" && (
        <Week days={days} savings={savings} anchor={weekAnchor} onAnchorChange={onWeekAnchorChange} />
      )}
      {subtab === "month" && (
        <Month
          days={days}
          onInspectWeek={(d) => {
            onInspectWeek(d);
            setSubtab("week");
          }}
        />
      )}
      {subtab === "calendar" && (
        <CalendarPage
          days={days}
          today={today}
          addExpense={addExpense}
          updateExpense={updateExpense}
          deleteExpense={deleteExpense}
        />
      )}
      {subtab === "2027" && (
        <YearJourney
          days={days}
          savings={savings}
          happinessGoals={happinessGoals}
          yearlyTargets={yearlyTargets}
          onSetYearlyTarget={onSetYearlyTarget}
          flash={flash}
        />
      )}
    </div>
  );
}

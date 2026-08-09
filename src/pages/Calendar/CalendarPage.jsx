import { useMemo, useState } from "react";
import { Calendar } from "../../components/Calendar/Calendar.jsx";
import { ExpenseForm } from "../../components/ExpenseForm/ExpenseForm.jsx";
import { ExpenseList } from "../../components/ExpenseList/ExpenseList.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { daySpent, daySaved } from "../../lib/calculations.js";
import { fmt, fmtSigned } from "../../lib/format.js";
import { formatDayLabel, addMonths, isFuture } from "../../lib/dates.js";
import "./CalendarPage.css";

export function CalendarPage({ days, today, addExpense, updateExpense, deleteExpense }) {
  const [ym, setYm] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [selectedDate, setSelectedDate] = useState(null);

  const info = useMemo(() => {
    if (!selectedDate) return null;
    const day = days[selectedDate];
    return {
      day,
      spent: day ? daySpent(day) : 0,
      saved: day ? daySaved(day) : 0,
      isToday: selectedDate === today,
      isFuture: isFuture(selectedDate),
    };
  }, [selectedDate, days, today]);

  return (
    <div className="calendar-page">
      <Calendar
        year={ym.y}
        month={ym.m}
        days={days}
        today={today}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onChangeMonth={(delta) => setYm(addMonths(ym.y, ym.m, delta))}
      />

      {selectedDate && (
        <section className="pt-card calendar-detail pt-fade-up">
          <div className="calendar-detail-head">
            <span className="calendar-detail-date">{formatDayLabel(selectedDate)}{info.isToday ? " · today" : ""}</span>
          </div>

          {!info.day ? (
            <EmptyState icon="📭" title="No records for this date" />
          ) : (
            <>
              <div className="calendar-detail-stats">
                <div><span>Received</span><strong>{fmt(info.day.received)}</strong></div>
                <div><span>Spent</span><strong>{fmt(info.spent)}</strong></div>
                <div><span>{info.isToday ? "Remaining" : "Saved"}</span><strong className={info.saved < 0 ? "calendar-detail-danger" : "calendar-detail-good"}>{fmtSigned(info.saved)}</strong></div>
              </div>

              {info.isToday && (
                <div className="calendar-detail-add">
                  <ExpenseForm onSubmit={(values) => addExpense(selectedDate, values)} />
                </div>
              )}

              <ExpenseList
                expenses={info.day.expenses}
                readOnly={info.isFuture}
                onEdit={info.isFuture ? undefined : (id, patch) => updateExpense(selectedDate, id, patch)}
                onDelete={info.isFuture ? undefined : (id) => deleteExpense(selectedDate, id)}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}

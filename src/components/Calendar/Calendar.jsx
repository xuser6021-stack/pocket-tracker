import { useMemo } from "react";
import { formatMonthLabel } from "../../lib/dates.js";
import { daySaved } from "../../lib/calculations.js";
import "./Calendar.css";

const pad = (n) => String(n).padStart(2, "0");
const WEEKDAY_HEAD = ["S", "M", "T", "W", "T", "F", "S"];

export function Calendar({ year, month, days, today, selectedDate, onSelectDate, onChangeMonth }) {
  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const dim = new Date(year, month + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < startOffset; i++) out.push(null);
    for (let d = 1; d <= dim; d++) out.push(`${year}-${pad(month + 1)}-${pad(d)}`);
    return out;
  }, [year, month]);

  return (
    <div className="pt-card calendar-card">
      <div className="calendar-head">
        <button className="calendar-nav-btn" onClick={() => onChangeMonth(-1)} aria-label="Previous month">‹</button>
        <span className="calendar-month-label">{formatMonthLabel(year, month)}</span>
        <button className="calendar-nav-btn" onClick={() => onChangeMonth(1)} aria-label="Next month">›</button>
      </div>

      <div className="calendar-weekday-row">
        {WEEKDAY_HEAD.map((d, i) => <span key={i} className="calendar-weekday">{d}</span>)}
      </div>

      <div className="calendar-grid">
        {cells.map((iso, i) => {
          if (!iso) return <span key={i} />;
          const day = days[iso];
          const isFuture = iso > today;
          const isToday = iso === today;
          const isSelected = iso === selectedDate;
          const saved = day && iso !== today ? daySaved(day) : null;
          let dotClass = "calendar-dot--none";
          if (day) dotClass = saved !== null ? (saved < 0 ? "calendar-dot--danger" : "calendar-dot--good") : "calendar-dot--today";

          return (
            <button
              key={i}
              className={`calendar-cell ${isToday ? "calendar-cell--today" : ""} ${isSelected ? "calendar-cell--selected" : ""}`}
              disabled={isFuture}
              onClick={() => onSelectDate(isSelected ? null : iso)}
              aria-current={isToday ? "date" : undefined}
              aria-pressed={isSelected}
            >
              {parseInt(iso.slice(8), 10)}
              {day && <span className={`calendar-dot ${dotClass}`} aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="calendar-legend">
        <span><i className="calendar-dot calendar-dot--good" /> Saved</span>
        <span><i className="calendar-dot calendar-dot--danger" /> Overspent</span>
        <span><i className="calendar-dot calendar-dot--none" style={{ background: "var(--border)" }} /> No data</span>
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { Wallet, TrendingDown, PiggyBank, Percent } from "lucide-react";
import { addWeeks, formatWeekRange, weekDates, formatDayShort, todayISO } from "../../lib/dates.js";
import { aggregate, categoryTotals, buildInsights, daySpent, daySaved } from "../../lib/calculations.js";
import { fmt, fmtSigned, fmtPct } from "../../lib/format.js";
import { calculateSavingsSummary } from "../../lib/savings.js";
import { StatCard } from "../../components/StatCard/StatCard.jsx";
import { WeeklyChart } from "../../components/WeeklyChart/WeeklyChart.jsx";
import { CategoryBreakdown } from "../../components/CategoryBreakdown/CategoryBreakdown.jsx";
import { ExpenseList } from "../../components/ExpenseList/ExpenseList.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { CATEGORY_MAP, DEFAULT_CATEGORY } from "../../types/index.js";
import "./Week.css";

export function Week({ days, savings, anchor, onAnchorChange }) {
  const [selectedDay, setSelectedDay] = useState(null);
  const today = todayISO();

  const dates = useMemo(() => weekDates(anchor), [anchor]);
  const validDates = dates.filter((d) => d <= today);
  const totals = useMemo(() => aggregate(days, validDates), [days, validDates]);
  const cats = useMemo(() => categoryTotals(days, validDates), [days, validDates]);
  const insights = useMemo(() => buildInsights(days, validDates), [days, validDates]);
  const weekSavingsSummary = useMemo(() => calculateSavingsSummary(savings, validDates), [savings, validDates]);
  const hasData = validDates.some((d) => days[d]);

  const chartData = dates.map((d) => ({
    label: formatDayShort(d).slice(0, 3),
    spent: d <= today ? daySpent(days[d]) : 0,
    saved: d <= today && days[d] ? daySaved(days[d]) : 0,
  }));

  return (
    <div className="week-page">
      <div className="range-nav">
        <button className="range-nav-btn" onClick={() => onAnchorChange(addWeeks(anchor, -1))} aria-label="Previous week">‹</button>
        <span className="range-nav-label">{formatWeekRange(anchor)}</span>
        <button className="range-nav-btn" onClick={() => onAnchorChange(addWeeks(anchor, 1))} aria-label="Next week">›</button>
      </div>

      {!hasData ? (
        <EmptyState icon="📅" title="No expenses recorded this week" subtitle="Come back once you've logged a few days." />
      ) : (
        <>
          <div className="stat-grid">
            <StatCard label="Received" value={fmt(totals.received)} icon={Wallet} />
            <StatCard label="Spent" value={fmt(totals.spent)} tone="danger" icon={TrendingDown} />
            <StatCard label="Saved" value={fmt(totals.saved)} emphasis icon={PiggyBank} />
            <StatCard label="Savings rate" value={fmtPct(totals.rate)} icon={Percent} />
          </div>

          <section className="pt-card week-section">
            <div className="week-section-title">Savings this week</div>
            <div className="week-savings-summary">
              <div className="week-savings-row"><span>Saved</span><strong>{fmt(weekSavingsSummary.automaticSavings + weekSavingsSummary.manualDeposits - weekSavingsSummary.withdrawals)}</strong></div>
              <div className="week-savings-row"><span>Used</span><strong>{fmt(weekSavingsSummary.withdrawals)}</strong></div>
              <div className="week-savings-row"><span>Net change</span><strong>{fmt(weekSavingsSummary.netChange)}</strong></div>
            </div>
          </section>

          <section className="pt-card week-section">
            <div className="week-section-title">Daily breakdown</div>
            <div className="week-table">
              {dates.map((d) => {
                const day = days[d];
                const isFuture = d > today;
                const s = day ? daySpent(day) : 0;
                const sv = day ? daySaved(day) : 0;
                return (
                  <button
                    key={d}
                    className={`week-table-row ${selectedDay === d ? "week-table-row--selected" : ""}`}
                    onClick={() => !isFuture && day && setSelectedDay(selectedDay === d ? null : d)}
                    disabled={isFuture || !day}
                  >
                    <span className="week-table-day">{formatDayShort(d).slice(0, 3)}</span>
                    <span className="week-table-val">{day ? fmt(day.received) : "—"}</span>
                    <span className="week-table-val week-table-val--danger">{day ? fmt(s) : "—"}</span>
                    <span className={`week-table-val ${sv < 0 ? "week-table-val--danger" : "week-table-val--good"}`}>{day ? fmtSigned(sv) : "—"}</span>
                  </button>
                );
              })}
            </div>
            {selectedDay && days[selectedDay] && (
              <div className="week-day-detail">
                <ExpenseList expenses={days[selectedDay].expenses} readOnly title={null} />
              </div>
            )}
          </section>

          <section className="pt-card week-section">
            <div className="week-section-title">This week</div>
            <WeeklyChart data={chartData} />
          </section>

          <section className="pt-card week-section">
            <CategoryBreakdown totals={cats} />
          </section>

          {insights && (
            <section className="pt-card week-section">
              <div className="week-section-title">Insights</div>
              <div className="insights-list">
                {insights.highestSpendDay && (
                  <div className="insight-row"><span>Highest spending day</span><strong>{formatDayShort(insights.highestSpendDay.date).slice(0, 3)} — {fmt(insights.highestSpendDay.amount)}</strong></div>
                )}
                {insights.bestSaveDay && (
                  <div className="insight-row"><span>Best saving day</span><strong>{formatDayShort(insights.bestSaveDay.date).slice(0, 3)} — {fmt(insights.bestSaveDay.amount)}</strong></div>
                )}
                {insights.biggestExpense && (
                  <div className="insight-row"><span>Biggest expense</span><strong>{insights.biggestExpense.note || (CATEGORY_MAP[insights.biggestExpense.category] || CATEGORY_MAP[DEFAULT_CATEGORY]).label} — {fmt(insights.biggestExpense.amount)}</strong></div>
                )}
                <div className="insight-row"><span>Average spent per day</span><strong>{fmt(insights.avgSpentPerDay)}</strong></div>
                <div className="insight-row"><span>Average saved per day</span><strong>{fmt(insights.avgSavedPerDay)}</strong></div>
                <div className="insight-row"><span>No-spend days</span><strong>{insights.noSpendDays}</strong></div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

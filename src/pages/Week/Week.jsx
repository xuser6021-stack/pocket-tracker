import { useMemo, useState } from "react";
import { Wallet, TrendingDown, PiggyBank, Percent } from "lucide-react";
import { addWeeks, formatWeekRange, weekDates, formatDayShort, todayISO } from "../../lib/dates.js";
import { aggregate, categoryTotals, buildInsights, daySpent, daySaved } from "../../lib/calculations.js";
import { fmt, fmtSigned, fmtPct } from "../../lib/format.js";
import { calculateSavingsSummary } from "../../lib/savings.js";
import { getTransportStats } from "../../lib/transport.js";
import { analyzeWorthIt, buildWeeklyNarrative, detectMoneyLeaks } from "../../lib/awareness.js";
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
  const transportStats = useMemo(() => getTransportStats(days, validDates), [days, validDates]);
  const worthIt = useMemo(() => analyzeWorthIt(days, validDates), [days, validDates]);
  const leaks = useMemo(() => detectMoneyLeaks(days, today), [days, today]);

  // Also include income allocated directly to Savings Wallet this week
  const allocatedSavingsThisWeek = useMemo(() => {
    return validDates.reduce((sum, iso) => {
      const day = days[iso];
      if (!day || !Array.isArray(day.incomes)) return sum;
      return sum + day.incomes.reduce((s, inc) => s + (Number(inc.allocations?.savings) || 0), 0);
    }, 0);
  }, [days, validDates]);

  const actualSavingsAdded = weekSavingsSummary.netChange + allocatedSavingsThisWeek;

  const narrative = useMemo(
    () =>
      buildWeeklyNarrative({
        totals,
        topCat: cats[0] || null,
        transportStats,
        savingsNet: actualSavingsAdded,
        worthIt,
      }),
    [totals, cats, transportStats, actualSavingsAdded, worthIt]
  );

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
          {narrative && (
            <section className="pt-card week-section" style={{ borderColor: "var(--primary)", background: "var(--primary-light)" }}>
              <div className="week-section-title">Weekly Review</div>
              <p style={{ margin: 0, fontSize: "13.5px", lineHeight: 1.5 }}>{narrative}</p>
            </section>
          )}

          <div className="stat-grid">
            <StatCard label="Received" value={fmt(totals.received)} icon={Wallet} />
            <StatCard label="Spent" value={fmt(totals.spent)} tone="danger" icon={TrendingDown} />
            <StatCard label="Saved" value={fmt(actualSavingsAdded)} emphasis icon={PiggyBank} />
            <StatCard label="Savings rate" value={fmtPct(totals.rate)} icon={Percent} />
          </div>

          <section className="pt-card week-section">
            <div className="week-section-title">Savings &amp; Transport Breakdown</div>
            <div className="week-savings-summary">
              <div className="week-savings-row"><span>Actual savings added</span><strong>{fmt(actualSavingsAdded)}</strong></div>
              <div className="week-savings-row"><span>Savings used</span><strong>{fmt(weekSavingsSummary.withdrawals)}</strong></div>
              <div className="week-savings-row"><span>⛽ Petrol ({transportStats.petrolCount})</span><strong>{fmt(transportStats.petrolTotal)}</strong></div>
              <div className="week-savings-row"><span>🚌 Bus ({transportStats.busCount})</span><strong>{fmt(transportStats.busTotal)}</strong></div>
            </div>
          </section>

          {worthIt.totalTagged > 0 && (
            <section className="pt-card week-section">
              <div className="week-section-title">Worth It? Awareness</div>
              <div className="week-savings-summary">
                {worthIt.options.map((o) => (
                  <div key={o.id} className="week-savings-row">
                    <span>{o.label} ({o.count})</span>
                    <strong>{fmt(o.amount)}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          {leaks.length > 0 && (
            <section className="pt-card week-section">
              <div className="week-section-title">Money Leak Detector (4-Week Estimates)</div>
              <div className="insights-list">
                {leaks.map((l) => (
                  <div key={l.category} className="insight-row">
                    <span>{l.icon} {l.label} ({l.weeklyCount} small purchases this week)</span>
                    <strong>{fmt(l.weeklyTotal)}/wk · ~{fmt(l.fourWeekEstimate)} est. / 4 wks</strong>
                  </div>
                ))}
              </div>
            </section>
          )}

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

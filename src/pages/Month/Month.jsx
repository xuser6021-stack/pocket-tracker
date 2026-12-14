import { useMemo, useState } from "react";
import { Wallet, TrendingDown, PiggyBank, Percent } from "lucide-react";
import { addMonths, formatMonthLabel, monthDates, weeksInMonth, todayISO, formatWeekRange, fromISO } from "../../lib/dates.js";
import { aggregate, categoryTotals } from "../../lib/calculations.js";
import { fmt, fmtPct } from "../../lib/format.js";
import { StatCard } from "../../components/StatCard/StatCard.jsx";
import { CategoryBreakdown } from "../../components/CategoryBreakdown/CategoryBreakdown.jsx";
import { MonthlyChart } from "../../components/MonthlyChart/MonthlyChart.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import "./Month.css";

export function Month({ days, onInspectWeek }) {
  const [ym, setYm] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const today = todayISO();

  const dates = useMemo(() => monthDates(ym.y, ym.m).filter((d) => d <= today), [ym, today]);
  const totals = useMemo(() => aggregate(days, dates), [days, dates]);
  const cats = useMemo(() => categoryTotals(days, dates), [days, dates]);
  const weeks = useMemo(() => weeksInMonth(ym.y, ym.m), [ym]);
  const hasData = dates.some((d) => days[d]);

  const weekRows = weeks.map((weekDates, i) => {
    const validWeekDates = weekDates.filter((d) => d <= today);
    const t = aggregate(days, validWeekDates);
    return { label: `Week ${i + 1}`, anchor: weekDates[0], range: formatWeekRange(fromISO(weekDates[0])), ...t };
  });

  const chartData = weekRows.map((w) => ({ label: w.label.replace("Week ", "W"), received: w.received, spent: w.spent, saved: w.saved }));

  return (
    <div className="month-page">
      <div className="range-nav">
        <button className="range-nav-btn" onClick={() => setYm(addMonths(ym.y, ym.m, -1))} aria-label="Previous month">‹</button>
        <span className="range-nav-label">{formatMonthLabel(ym.y, ym.m)}</span>
        <button className="range-nav-btn" onClick={() => setYm(addMonths(ym.y, ym.m, 1))} aria-label="Next month">›</button>
      </div>

      {!hasData ? (
        <EmptyState icon="🗓️" title="No spending data yet" subtitle="This month's review will fill in as you go." />
      ) : (
        <>
          <div className="stat-grid">
            <StatCard label="Received" value={fmt(totals.received)} icon={Wallet} />
            <StatCard label="Spent" value={fmt(totals.spent)} tone="danger" icon={TrendingDown} />
            <StatCard label="Saved" value={fmt(totals.saved)} emphasis icon={PiggyBank} />
            <StatCard label="Savings rate" value={fmtPct(totals.rate)} icon={Percent} />
          </div>

          <section className="pt-card month-section">
            <div className="month-section-title">Averages &amp; activity</div>
            <div className="month-avg-grid">
              <div className="month-avg-item"><span>Avg received / day</span><strong>{fmt(totals.activeDays ? totals.received / totals.activeDays : 0)}</strong></div>
              <div className="month-avg-item"><span>Avg spent / day</span><strong>{fmt(totals.activeDays ? totals.spent / totals.activeDays : 0)}</strong></div>
              <div className="month-avg-item"><span>Avg saved / day</span><strong>{fmt(totals.activeDays ? totals.saved / totals.activeDays : 0)}</strong></div>
              <div className="month-avg-item"><span>Active days</span><strong>{totals.activeDays}</strong></div>
              <div className="month-avg-item"><span>No-spend days</span><strong>{totals.noSpendDays}</strong></div>
            </div>
          </section>

          <section className="pt-card month-section">
            <div className="month-section-title">Category analysis</div>
            <CategoryBreakdown totals={cats} title={null} />
          </section>

          <section className="pt-card month-section">
            <div className="month-section-title">Week by week</div>
            <MonthlyChart data={chartData} />
            <div className="week-by-week-list">
              {weekRows.map((w) => (
                <button key={w.label} className="week-by-week-row" onClick={() => onInspectWeek?.(fromISO(w.anchor))}>
                  <span className="wbw-label">{w.label}</span>
                  <span className="wbw-vals">
                    <span>Received {fmt(w.received)}</span>
                    <span>Spent {fmt(w.spent)}</span>
                    <span className={w.saved < 0 ? "wbw-danger" : "wbw-good"}>Saved {fmt(w.saved)}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

import { useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { MONTH_NAMES, monthDates, todayISO } from "../../lib/dates.js";
import { aggregate } from "../../lib/calculations.js";
import { calculateSavingsSummary } from "../../lib/savings.js";
import { summarizeHappinessGoals } from "../../lib/happiness.js";
import { fmt, fmtPct } from "../../lib/format.js";
import { Button } from "../../components/ui/Button.jsx";
import "./YearJourney.css";

const MILESTONES = [1000, 2500, 5000, 10000, 20000];

export function YearJourney({ days, savings, happinessGoals, yearlyTargets, onSetYearlyTarget, flash }) {
  const [year, setYear] = useState(() => {
    const y = new Date().getFullYear();
    return y >= 2027 ? y : 2027;
  });
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState("");
  const today = todayISO();

  const target = Number(yearlyTargets?.[String(year)]) || 12000;
  const goalSummary = useMemo(() => summarizeHappinessGoals(happinessGoals), [happinessGoals]);

  const monthlyData = useMemo(() => {
    return MONTH_NAMES.map((name, mIdx) => {
      const dates = monthDates(year, mIdx).filter((d) => d <= today);
      const totals = aggregate(days, dates);
      const savSummary = calculateSavingsSummary(savings, dates);
      const allocatedSavings = dates.reduce((sum, iso) => {
        const day = days[iso];
        if (!day || !Array.isArray(day.incomes)) return sum;
        return sum + day.incomes.reduce((s, inc) => s + (Number(inc.allocations?.savings) || 0), 0);
      }, 0);
      const actualSaved = savSummary.netChange + allocatedSavings;
      return {
        month: name.slice(0, 3),
        fullMonth: name,
        income: totals.received,
        spent: totals.spent,
        saved: Math.max(0, actualSaved),
        netSaved: actualSaved,
      };
    });
  }, [days, savings, year, today]);

  const yearTotals = useMemo(() => {
    return monthlyData.reduce(
      (acc, m) => {
        acc.income += m.income;
        acc.spent += m.spent;
        acc.saved += m.netSaved;
        return acc;
      },
      { income: 0, spent: 0, saved: 0 }
    );
  }, [monthlyData]);

  const progressPct = target > 0 ? Math.min(100, Math.max(0, (yearTotals.saved / target) * 100)) : 0;
  const savingsRate = yearTotals.income > 0 ? ((yearTotals.income - yearTotals.spent) / yearTotals.income) * 100 : 0;

  const saveTarget = () => {
    const val = Number(targetInput);
    if (!Number.isFinite(val) || val <= 0) {
      flash("Enter a valid annual target");
      return;
    }
    onSetYearlyTarget(year, val);
    setEditingTarget(false);
    flash(`${year} target updated`);
  };

  return (
    <div className="year-page pt-fade-up">
      <div className="range-nav">
        <button className="range-nav-btn" onClick={() => setYear((y) => y - 1)} aria-label="Previous year">‹</button>
        <span className="range-nav-label">Pocket {year} Journey</span>
        <button className="range-nav-btn" onClick={() => setYear((y) => y + 1)} aria-label="Next year">›</button>
      </div>

      <section className="pt-card year-hero">
        <div className="year-hero-top">
          <div>
            <span>{year} Actual Savings</span>
            <strong>{fmt(yearTotals.saved)}</strong>
          </div>
          <button
            type="button"
            className="wallet-link-btn"
            onClick={() => {
              setTargetInput(String(target));
              setEditingTarget(!editingTarget);
            }}
          >
            {editingTarget ? "Cancel" : `Target: ${fmt(target)}`}
          </button>
        </div>

        {editingTarget && (
          <div className="year-target-edit">
            <input
              type="number"
              min="1"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              placeholder="Annual savings target ₹"
            />
            <Button size="sm" onClick={saveTarget}>Save</Button>
          </div>
        )}

        <div className="wallet-progress-track">
          <div className="wallet-progress-fill" style={{ width: `${progressPct}%`, background: "var(--primary)" }} />
        </div>
        <div className="year-hero-foot">
          <span>{fmtPct(progressPct)} of {year} target</span>
          <span>Savings rate: {fmtPct(savingsRate)}</span>
        </div>
      </section>

      <div className="year-stat-grid">
        <div className="pt-card year-stat">
          <span>{year} Income</span>
          <strong>{fmt(yearTotals.income)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>{year} Spent</span>
          <strong className="text-danger">{fmt(yearTotals.spent)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Happiness Goals</span>
          <strong className="text-good">{fmt(goalSummary.totalSavedInGoals)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Completed Goals</span>
          <strong>{goalSummary.completedCount}</strong>
        </div>
      </div>

      <section className="pt-card year-section">
        <div className="year-section-title">Month-by-Month Income vs Spending</div>
        <div className="year-chart-wrap">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyData} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", fontSize: "12px" }}
                formatter={(val) => fmt(val)}
              />
              <Bar dataKey="income" name="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="spent" name="Spent" fill="#f87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="pt-card year-section">
        <div className="year-section-title">{year} Milestones</div>
        <div className="year-milestones">
          {MILESTONES.map((m) => {
            const reached = yearTotals.saved >= m;
            return (
              <span key={m} className={`year-milestone ${reached ? "is-reached" : ""}`}>
                {reached ? "✓ " : ""}{fmt(m)}
              </span>
            );
          })}
        </div>
      </section>
    </div>
  );
}

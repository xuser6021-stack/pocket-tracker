import { useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { CATEGORY_MAP, DEFAULT_CATEGORY } from "../../types/index.js";
import { MONTH_NAMES, monthDates, todayISO } from "../../lib/dates.js";
import { aggregate, categoryTotals } from "../../lib/calculations.js";
import { calculateSavingsSummary } from "../../lib/savings.js";
import { summarizeHappinessGoals } from "../../lib/happiness.js";
import { fmt, fmtPct } from "../../lib/format.js";
import { Button } from "../../components/ui/Button.jsx";
import "./YearJourney.css";

const MILESTONES = [1000, 2500, 5000, 10000, 20000];

export function YearJourney({ days, savings, happinessGoals, yearlyTargets, onSetYearlyTarget, flash }) {
  const [year, setYear] = useState(() => {
    const y = new Date().getFullYear();
    return y >= 2026 ? y : 2027;
  });
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState("");
  const today = todayISO();
  const now = new Date();

  const target = Number(yearlyTargets?.[String(year)]) || 12000;
  const monthlySavingsTarget = target / 12;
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

  const currentMonthDates = useMemo(
    () => monthDates(now.getFullYear(), now.getMonth()).filter((d) => d <= today),
    [today]
  );
  const currentMonthSpent = useMemo(() => aggregate(days, currentMonthDates).spent, [days, currentMonthDates]);

  const bestSavingMonth = useMemo(() => {
    const positive = monthlyData.filter((m) => m.netSaved > 0);
    if (positive.length === 0) return null;
    return positive.reduce((best, m) => (m.netSaved > best.netSaved ? m : best), positive[0]);
  }, [monthlyData]);

  const yearAllDates = useMemo(() => {
    const list = [];
    for (let m = 0; m < 12; m++) {
      list.push(...monthDates(year, m).filter((d) => d <= today));
    }
    return list;
  }, [year, today]);

  const biggestCategory = useMemo(() => {
    const cats = categoryTotals(days, yearAllDates);
    if (cats.length === 0) return null;
    const top = cats[0];
    const meta = CATEGORY_MAP[top.category] || CATEGORY_MAP[DEFAULT_CATEGORY];
    return { label: `${meta.icon} ${meta.label}`, amount: top.amount };
  }, [days, yearAllDates]);

  // Forecast yearly savings based strictly on active months with recorded savings
  const monthsWithData = monthlyData.filter((m) => m.income > 0 || m.spent > 0 || m.netSaved !== 0).length;
  const estimatedYearlySavings = monthsWithData > 0 ? Math.round((yearTotals.saved / monthsWithData) * 12) : 0;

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
        <span className="range-nav-label">Financial Independence · {year}</span>
        <button className="range-nav-btn" onClick={() => setYear((y) => y + 1)} aria-label="Next year">›</button>
      </div>

      <section className="pt-card year-hero">
        <div className="year-hero-top">
          <div>
            <span>{year} Actual Savings (Recorded)</span>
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
          <span>Total Income ({year})</span>
          <strong>{fmt(yearTotals.income)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Total Expenses ({year})</span>
          <strong className="text-danger">{fmt(yearTotals.spent)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>This Month Spending</span>
          <strong className="text-danger">{fmt(currentMonthSpent)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Monthly Savings Target</span>
          <strong>{fmt(monthlySavingsTarget)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Goals Saved ({goalSummary.completedCount} done)</span>
          <strong className="text-good">{fmt(goalSummary.totalSavedInGoals)}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Est. Yearly Savings (Forecast)</span>
          <strong className="text-good">{monthsWithData > 0 ? fmt(estimatedYearlySavings) : "Need data"}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Best Saving Month</span>
          <strong>{bestSavingMonth ? `${bestSavingMonth.month} (${fmt(bestSavingMonth.netSaved)})` : "—"}</strong>
        </div>
        <div className="pt-card year-stat">
          <span>Biggest Spend Category</span>
          <strong>{biggestCategory ? `${biggestCategory.label} (${fmt(biggestCategory.amount)})` : "—"}</strong>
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

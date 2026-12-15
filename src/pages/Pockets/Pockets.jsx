import { useMemo, useState } from "react";
import { ArrowLeftRight, Fuel, ShieldAlert, Flame, Sparkles } from "lucide-react";
import { CATEGORIES, CHALLENGE_TYPES } from "../../types/index.js";
import { fmt, fmtPct } from "../../lib/format.js";
import { buildTransportDashboard, compareJourney } from "../../lib/transport.js";
import { evaluateBudgets } from "../../lib/budgets.js";
import { evaluateNoSpendChallenge } from "../../lib/awareness.js";
import { buildSavingsAssistant } from "../../lib/studentPlanner.js";
import { todayISO } from "../../lib/dates.js";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import "./Pockets.css";

const SUBTABS = [
  { id: "wallets", label: "4 Pockets" },
  { id: "assistant", label: "Coach & Plan" },
  { id: "transport", label: "Bus vs Bike" },
  { id: "budgets", label: "Budgets" },
  { id: "challenge", label: "Streaks" },
];

export function Pockets({
  initialSubtab = "wallets",
  days,
  savings,
  walletStates,
  budgets,
  transportSettings,
  noSpendChallenge,
  allowancePlan,
  onOpenTransfer,
  onOpenDepositSavings,
  onOpenWithdrawSavings,
  onUpdateBudgets,
  onUpdateTransportSettings,
  onUpdateNoSpendChallenge,
  onUpdateAllowancePlan,
  flash,
}) {
  const [subtab, setSubtab] = useState(initialSubtab);
  const [expandedWallet, setExpandedWallet] = useState(null);

  // Journey comparator state
  const [compDistance, setCompDistance] = useState("10");
  const [compBusFare, setCompBusFare] = useState(String(transportSettings?.defaultBusFare ?? 30));
  const [compPetrolOverride, setCompPetrolOverride] = useState("");

  // Budget form state
  const [editingBudgets, setEditingBudgets] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(() => ({
    daily: budgets?.daily || "",
    weekly: budgets?.weekly || "",
    monthly: budgets?.monthly || "",
    categories: { ...(budgets?.categories || {}) },
    gentle: budgets?.warningThresholds?.gentle ?? 70,
    warning: budgets?.warningThresholds?.warning ?? 90,
    reached: budgets?.warningThresholds?.reached ?? 100,
  }));

  // Transport settings draft
  const [editingTransport, setEditingTransport] = useState(false);
  const [trDraft, setTrDraft] = useState(() => ({ ...transportSettings }));

  // Allowance plan draft
  const [planDraft, setPlanDraft] = useState(() => ({
    dailyCollegeAllowance: allowancePlan?.dailyCollegeAllowance ?? 150,
    dailySpendingLimit: allowancePlan?.dailySpendingLimit ?? 80,
    monthlyAdditionalIncome: allowancePlan?.monthlyAdditionalIncome ?? 1000,
  }));

  const today = todayISO();
  const assistant = useMemo(
    () => buildSavingsAssistant(days, savings, allowancePlan, today),
    [days, savings, allowancePlan, today]
  );
  const transportDash = useMemo(
    () => buildTransportDashboard(days, transportSettings),
    [days, transportSettings]
  );
  const journey = useMemo(
    () =>
      compareJourney({
        distanceKm: parseFloat(compDistance) || 0,
        busFare: parseFloat(compBusFare) || 0,
        petrolCostOverride: compPetrolOverride,
        settings: transportSettings,
      }),
    [compDistance, compBusFare, compPetrolOverride, transportSettings]
  );
  const budgetEval = useMemo(() => evaluateBudgets(days, budgets), [days, budgets]);
  const challengeEval = useMemo(
    () => evaluateNoSpendChallenge(days, noSpendChallenge, today, allowancePlan),
    [days, noSpendChallenge, today, allowancePlan]
  );

  const saveBudgets = () => {
    const cleanCats = {};
    for (const [k, v] of Object.entries(budgetDraft.categories || {})) {
      const n = Number(v);
      if (n > 0) cleanCats[k] = n;
    }
    onUpdateBudgets({
      daily: Math.max(0, Number(budgetDraft.daily) || 0),
      weekly: Math.max(0, Number(budgetDraft.weekly) || 0),
      monthly: Math.max(0, Number(budgetDraft.monthly) || 0),
      categories: cleanCats,
      warningThresholds: {
        gentle: Math.min(100, Math.max(10, Number(budgetDraft.gentle) || 70)),
        warning: Math.min(100, Math.max(20, Number(budgetDraft.warning) || 90)),
        reached: Math.min(150, Math.max(50, Number(budgetDraft.reached) || 100)),
      },
    });
    setEditingBudgets(false);
    flash("Budgets updated");
  };

  const saveTransportConfig = () => {
    onUpdateTransportSettings({
      petrolPricePerLitre: Math.max(1, Number(trDraft.petrolPricePerLitre) || 105),
      vehicleMileageKmPerLitre: Math.max(1, Number(trDraft.vehicleMileageKmPerLitre) || 45),
      defaultBusFare: Math.max(0, Number(trDraft.defaultBusFare) || 70),
      typicalBikeCost: Math.max(1, Number(trDraft.typicalBikeCost) || 120),
      monthlyBudget: Math.max(0, Number(trDraft.monthlyBudget) || 0),
    });
    setEditingTransport(false);
    flash("Transport settings saved");
  };

  const saveAllowancePlan = () => {
    const dailyAllowance = Math.max(0, Number(planDraft.dailyCollegeAllowance) || 0);
    const dailyLimit = Math.max(0, Number(planDraft.dailySpendingLimit) || 0);
    const monthlyExtra = Math.max(0, Number(planDraft.monthlyAdditionalIncome) || 0);
    onUpdateAllowancePlan({
      dailyCollegeAllowance: dailyAllowance,
      dailySpendingLimit: dailyLimit,
      monthlyAdditionalIncome: monthlyExtra,
    });
    flash("Allowance plan saved");
  };

  return (
    <div className="pockets-page">
      <header className="pockets-header">
        <div>
          <h1 className="pockets-title">Money Pockets</h1>
          <p className="pockets-sub">Organize spending, commute smarter &amp; protect your savings.</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => onOpenTransfer("college", "savings")}>
          <ArrowLeftRight size={14} /> Move
        </Button>
      </header>

      <div className="pockets-subtabs" role="tablist">
        {SUBTABS.map((t) => (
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

      {subtab === "wallets" && (
        <div className="pockets-stack pt-fade-up">
          <div className="pockets-overview-bar pt-card">
            <div>
              <span>Available (College + Enjoyment)</span>
              <strong>{fmt(walletStates.availableMoney)}</strong>
            </div>
            <div>
              <span>Confirmed Savings</span>
              <strong className="text-good">{fmt(walletStates.confirmedSavings)}</strong>
            </div>
            <div>
              <span>Happiness Fund</span>
              <strong className="text-good">{fmt(walletStates.happinessBalance)}</strong>
            </div>
          </div>

          {walletStates.list.map((w) => {
            const totalIn = w.allocated + w.transfersIn;
            const spentPct = totalIn > 0 ? Math.min(100, (w.spent / totalIn) * 100) : 0;
            const isExpanded = expandedWallet === w.id;
            return (
              <section key={w.id} className="pt-card wallet-card">
                <div className="wallet-card-head">
                  <div className="wallet-card-id">
                    <span className="wallet-icon">{w.icon}</span>
                    <div>
                      <h3>{w.name}</h3>
                      <p>{w.description}</p>
                    </div>
                  </div>
                  <div className="wallet-balance">{fmt(w.balance)}</div>
                </div>

                <div className="wallet-metrics">
                  <span>Allocated: <strong>{fmt(w.allocated)}</strong></span>
                  <span>Spent: <strong>{fmt(w.spent)}</strong></span>
                  {w.transfersIn > 0 && <span>In: <strong>+{fmt(w.transfersIn)}</strong></span>}
                  {w.transfersOut > 0 && <span>Out: <strong>-{fmt(w.transfersOut)}</strong></span>}
                </div>

                <div className="wallet-progress-track">
                  <div
                    className="wallet-progress-fill"
                    style={{ width: `${100 - spentPct}%`, background: w.accent }}
                  />
                </div>

                <div className="wallet-actions">
                  <button
                    type="button"
                    className="wallet-link-btn"
                    onClick={() => setExpandedWallet(isExpanded ? null : w.id)}
                  >
                    {isExpanded ? "Hide history" : `History (${w.transactions.length})`}
                  </button>
                  <div className="wallet-action-btns">
                    {w.id === "savings" && (
                      <>
                        <Button size="sm" variant="secondary" onClick={onOpenDepositSavings}>+ Deposit</Button>
                        <Button size="sm" variant="ghost" onClick={onOpenWithdrawSavings}>Use</Button>
                      </>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => onOpenTransfer(w.id, w.id === "savings" ? "college" : "savings")}>
                      Transfer
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="wallet-history">
                    {w.transactions.length === 0 ? (
                      <p className="wallet-empty-tx">No transactions in this pocket yet.</p>
                    ) : (
                      w.transactions.slice(0, 12).map((tx) => (
                        <div key={tx.id} className="wallet-tx-row">
                          <div>
                            <strong>{tx.label}</strong>
                            <small>{tx.date}</small>
                          </div>
                          <span className={tx.amount >= 0 ? "text-good" : "text-danger"}>
                            {tx.amount >= 0 ? `+${fmt(tx.amount)}` : fmt(tx.amount)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {subtab === "assistant" && (
        <div className="pockets-stack pt-fade-up">
          <section className="pt-card pockets-section">
            <div className="pockets-section-head">
              <h3><Sparkles size={16} /> Student Allowance Planner</h3>
            </div>
            <div className="config-grid">
              <label>
                <span>Daily college allowance (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={planDraft.dailyCollegeAllowance}
                  onChange={(e) => setPlanDraft({ ...planDraft, dailyCollegeAllowance: e.target.value })}
                />
              </label>
              <label>
                <span>Daily spending limit (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={planDraft.dailySpendingLimit}
                  onChange={(e) => setPlanDraft({ ...planDraft, dailySpendingLimit: e.target.value })}
                />
              </label>
              <label>
                <span>Monthly extra income (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={planDraft.monthlyAdditionalIncome}
                  onChange={(e) => setPlanDraft({ ...planDraft, monthlyAdditionalIncome: e.target.value })}
                />
              </label>
            </div>
            <div className="comparator-result">
              <div>
                <span>Daily Allowance</span>
                <strong>{fmt(Number(planDraft.dailyCollegeAllowance) || 0)}</strong>
              </div>
              <div>
                <span>Spending Limit</span>
                <strong>{fmt(Number(planDraft.dailySpendingLimit) || 0)}</strong>
              </div>
              <div>
                <span>Suggested Save</span>
                <strong className="text-good">
                  {fmt(Math.max(0, (Number(planDraft.dailyCollegeAllowance) || 0) - (Number(planDraft.dailySpendingLimit) || 0)))}
                </strong>
              </div>
            </div>
            <Button size="sm" onClick={saveAllowancePlan}>Save Allowance Plan</Button>
          </section>

          <section className="pt-card pockets-section">
            <div className="pockets-section-head">
              <h3>Smart Savings Assistant</h3>
            </div>
            <p className="comparator-tip">
              Recommended safe daily saving: <strong className="text-good">{fmt(assistant.recommendedDaily)}/day</strong> (protects essential transport, food &amp; study spending).
            </p>
            <div className="comparator-result">
              <div>
                <span>Daily Potential</span>
                <strong>{fmt(assistant.potential.daily)}</strong>
              </div>
              <div>
                <span>Weekly (5 days)</span>
                <strong>{fmt(assistant.potential.weekly)}</strong>
              </div>
              <div>
                <span>Monthly Est.</span>
                <strong className="text-good">{fmt(assistant.potential.monthly)}</strong>
              </div>
            </div>
            <div className="transport-compare-rows">
              <div className="transport-compare-row">
                <span>Yearly Potential (Estimate)</span>
                <strong className="text-good">{fmt(assistant.potential.yearly)}</strong>
              </div>
              <div className="transport-compare-row">
                <span>Last 30 Days: Actual vs Planned</span>
                <span>Actual <strong>{fmt(assistant.actualSaved30)}</strong> · Planned {fmt(assistant.plannedMonthly30)}</span>
              </div>
            </div>
            {assistant.suggestions.length > 0 && (
              <div className="wallet-history">
                {assistant.suggestions.map((s, idx) => (
                  <p key={idx} className="comparator-tip">• {s}</p>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {subtab === "transport" && (
        <div className="pockets-stack pt-fade-up">
          {(transportDash.overBudget || transportDash.nearBudget) && (
            <div className={`pt-card transport-alert ${transportDash.overBudget ? "is-danger" : "is-warn"}`}>
              <ShieldAlert size={18} />
              <div>
                <strong>
                  {transportDash.overBudget
                    ? `Monthly transport budget exceeded (${fmt(transportDash.month.totalSpent)} / ${fmt(transportDash.budget)})`
                    : `Approaching transport budget (${fmtPct(transportDash.budgetPct)} used)`}
                </strong>
                <p>Taking the bus a few days this week can help bring this back on track.</p>
              </div>
            </div>
          )}

          <div className="transport-stat-grid">
            <div className="pt-card transport-stat">
              <span>⛽ Petrol (This Month)</span>
              <strong className="text-danger">{fmt(transportDash.month.petrolTotal)}</strong>
              <small>{transportDash.month.petrolCount} entries · Avg {fmt(transportDash.month.avgPetrolCost)}</small>
            </div>
            <div className="pt-card transport-stat">
              <span>🚌 Bus (This Month)</span>
              <strong className="text-good">{fmt(transportDash.month.busTotal)}</strong>
              <small>{transportDash.month.busCount} entries · Avg {fmt(transportDash.month.avgBusCost)}</small>
            </div>
          </div>

          <section className="pt-card pockets-section">
            <div className="pockets-section-head">
              <h3><Fuel size={16} /> Bus vs Petrol Journey Comparator</h3>
              <button type="button" className="wallet-link-btn" onClick={() => setEditingTransport(!editingTransport)}>
                {editingTransport ? "Close" : "Configure"}
              </button>
            </div>

            {editingTransport && (
              <div className="config-grid">
                <label>
                  <span>Petrol price (₹/L)</span>
                  <input type="number" value={trDraft.petrolPricePerLitre} onChange={(e) => setTrDraft({ ...trDraft, petrolPricePerLitre: e.target.value })} />
                </label>
                <label>
                  <span>Vehicle mileage (km/L)</span>
                  <input type="number" value={trDraft.vehicleMileageKmPerLitre} onChange={(e) => setTrDraft({ ...trDraft, vehicleMileageKmPerLitre: e.target.value })} />
                </label>
                <label>
                  <span>Default bus fare (₹)</span>
                  <input type="number" value={trDraft.defaultBusFare} onChange={(e) => setTrDraft({ ...trDraft, defaultBusFare: e.target.value })} />
                </label>
                <label>
                  <span>Typical bike petrol trip (₹)</span>
                  <input type="number" value={trDraft.typicalBikeCost ?? 120} onChange={(e) => setTrDraft({ ...trDraft, typicalBikeCost: e.target.value })} />
                </label>
                <label>
                  <span>Monthly transport budget (₹)</span>
                  <input type="number" value={trDraft.monthlyBudget} onChange={(e) => setTrDraft({ ...trDraft, monthlyBudget: e.target.value })} />
                </label>
                <Button size="sm" onClick={saveTransportConfig}>Save Settings</Button>
              </div>
            )}

            <div className="comparator-inputs">
              <label>
                <span>Distance (km)</span>
                <input type="number" min="0" value={compDistance} onChange={(e) => setCompDistance(e.target.value)} />
              </label>
              <label>
                <span>Bus fare (₹)</span>
                <input type="number" min="0" value={compBusFare} onChange={(e) => setCompBusFare(e.target.value)} />
              </label>
              <label>
                <span>Petrol cost (optional)</span>
                <input type="number" min="0" placeholder="Auto" value={compPetrolOverride} onChange={(e) => setCompPetrolOverride(e.target.value)} />
              </label>
            </div>

            <div className="comparator-result">
              <div>
                <span>Bus Journey</span>
                <strong className="text-good">{fmt(journey.bus)}</strong>
              </div>
              <div>
                <span>Petrol Journey</span>
                <strong className="text-danger">{fmt(journey.petrol)}</strong>
              </div>
              <div>
                <span>Save with Bus</span>
                <strong className="text-good">{fmt(journey.savingsWithBus)}</strong>
              </div>
            </div>
            {journey.savingsWithBus > 0 && (
              <p className="comparator-tip">
                Choosing the bus for 20 college days could save an estimated <strong>{fmt(journey.monthly20TripsSavings)}/month</strong> for your Happiness Fund.
              </p>
            )}
          </section>

          <section className="pt-card pockets-section">
            <div className="pockets-section-head">
              <h3>Weekly vs Monthly Transport</h3>
            </div>
            <div className="transport-compare-rows">
              <div className="transport-compare-row">
                <span>This Week</span>
                <span>Petrol {fmt(transportDash.week.petrolTotal)} · Bus {fmt(transportDash.week.busTotal)} · Total <strong>{fmt(transportDash.week.totalSpent)}</strong></span>
              </div>
              <div className="transport-compare-row">
                <span>This Month</span>
                <span>Petrol {fmt(transportDash.month.petrolTotal)} · Bus {fmt(transportDash.month.busTotal)} · Total <strong>{fmt(transportDash.month.totalSpent)}</strong></span>
              </div>
              {transportDash.actualBusSavingsMonth > 0 && (
                <div className="transport-compare-row">
                  <span>Actual Bus Savings (vs {fmt(transportSettings?.typicalBikeCost ?? 120)} bike)</span>
                  <strong className="text-good">{fmt(transportDash.actualBusSavingsMonth)}</strong>
                </div>
              )}
            </div>
            <p className="comparator-tip">
              Note: Choose the option that fits your schedule and safety — bus saves money on regular days, while bike/petrol may be practical when time is tight.
            </p>
          </section>

          <section className="pt-card pockets-section">
            <div className="pockets-section-head">
              <h3>Recent Transport Entries</h3>
            </div>
            {transportDash.month.entries.length === 0 ? (
              <EmptyState icon="🚌" title="No transport entries this month" subtitle="Add a Transport expense on Today and choose Bus or Petrol." />
            ) : (
              <div className="wallet-history">
                {transportDash.month.entries.slice(0, 15).map((e) => (
                  <div key={e.id} className="wallet-tx-row">
                    <div>
                      <strong>{e.mode === "petrol" ? "⛽ Petrol" : e.mode === "bus" ? "🚌 Bus" : "🚲 Other"} {e.note ? `· ${e.note}` : ""}</strong>
                      <small>{e.date}{e.distanceKm ? ` · ${e.distanceKm} km` : ""}</small>
                    </div>
                    <span className="text-danger">{fmt(e.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {subtab === "budgets" && (
        <div className="pockets-stack pt-fade-up">
          <section className="pt-card pockets-section">
            <div className="pockets-section-head">
              <h3>Spending Limits &amp; Alerts</h3>
              <Button size="sm" variant="secondary" onClick={() => setEditingBudgets(!editingBudgets)}>
                {editingBudgets ? "Cancel" : "Configure"}
              </Button>
            </div>

            {editingBudgets ? (
              <div className="config-grid">
                <label><span>Daily limit (₹)</span><input type="number" min="0" value={budgetDraft.daily} onChange={(e) => setBudgetDraft({ ...budgetDraft, daily: e.target.value })} /></label>
                <label><span>Weekly limit (₹)</span><input type="number" min="0" value={budgetDraft.weekly} onChange={(e) => setBudgetDraft({ ...budgetDraft, weekly: e.target.value })} /></label>
                <label><span>Monthly limit (₹)</span><input type="number" min="0" value={budgetDraft.monthly} onChange={(e) => setBudgetDraft({ ...budgetDraft, monthly: e.target.value })} /></label>
                <div className="config-thresholds">
                  <span>Warning thresholds (%)</span>
                  <div className="threshold-inputs">
                    <input type="number" value={budgetDraft.gentle} onChange={(e) => setBudgetDraft({ ...budgetDraft, gentle: e.target.value })} title="Gentle reminder %" />
                    <input type="number" value={budgetDraft.warning} onChange={(e) => setBudgetDraft({ ...budgetDraft, warning: e.target.value })} title="Warning %" />
                    <input type="number" value={budgetDraft.reached} onChange={(e) => setBudgetDraft({ ...budgetDraft, reached: e.target.value })} title="Limit reached %" />
                  </div>
                </div>
                <div className="config-cats">
                  <span>Monthly category limits (₹)</span>
                  {CATEGORIES.map((c) => (
                    <label key={c.id} className="config-cat-row">
                      <span>{c.icon} {c.label}</span>
                      <input
                        type="number"
                        min="0"
                        placeholder="No limit"
                        value={budgetDraft.categories[c.id] || ""}
                        onChange={(e) =>
                          setBudgetDraft({
                            ...budgetDraft,
                            categories: { ...budgetDraft.categories, [c.id]: e.target.value },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <Button onClick={saveBudgets}>Save Budgets</Button>
              </div>
            ) : budgetEval.items.length === 0 ? (
              <EmptyState icon="🎯" title="No budgets configured yet" subtitle="Set flexible daily, weekly, or category limits — we'll gently alert you without ever blocking expenses." />
            ) : (
              <div className="budget-list">
                {budgetEval.items.map((item) => (
                  <div key={item.id} className="budget-item">
                    <div className="budget-item-head">
                      <span>{item.label} <small>({item.scope})</small></span>
                      <strong>{fmt(item.spent)} / {fmt(item.limit)}</strong>
                    </div>
                    <div className="wallet-progress-track">
                      <div
                        className={`wallet-progress-fill budget-fill--${item.level}`}
                        style={{ width: `${Math.min(100, item.pct)}%` }}
                      />
                    </div>
                    <div className="budget-item-foot">
                      <span>{fmtPct(item.pct)} used</span>
                      <span>{item.spent > item.limit ? `Over by ${fmt(item.spent - item.limit)}` : `${fmt(item.remaining)} left`}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {subtab === "challenge" && (
        <div className="pockets-stack pt-fade-up">
          <section className="pt-card pockets-section">
            <div className="pockets-section-head">
              <h3><Flame size={16} /> No-Spend Challenge</h3>
              {challengeEval.active && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onUpdateNoSpendChallenge({ paused: !noSpendChallenge.paused })}
                >
                  {noSpendChallenge.paused ? "Resume" : "Pause"}
                </Button>
              )}
            </div>
            <p className="challenge-desc">
              Skip non-essential spending while keeping college essentials (like bus fares, food, and study) guilt-free.
            </p>

            {challengeEval.active ? (
              <div className="challenge-active">
                <div className="challenge-stats">
                  <div><span>Completed</span><strong>{challengeEval.completedDays} / {challengeEval.durationDays} days</strong></div>
                  <div><span>Current Streak</span><strong>{challengeEval.streak} days 🔥</strong></div>
                  <div><span>Grace Left</span><strong>{Math.max(0, challengeEval.graceAllowed - challengeEval.graceUsed)} missed OK</strong></div>
                </div>
                <div className="wallet-progress-track">
                  <div className="wallet-progress-fill" style={{ width: `${challengeEval.progressPct}%`, background: "var(--primary)" }} />
                </div>
                <p className="comparator-tip" style={{ marginTop: "8px" }}>
                  Est. retained: <strong className="text-good">{fmt(challengeEval.retainedEstimate)}</strong> · Missing a day within your grace allowance never resets your progress.
                </p>
                <div className="challenge-actions">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      onUpdateNoSpendChallenge({ active: false, paused: false, startDate: null });
                      flash("Challenge ended");
                    }}
                  >
                    End Challenge
                  </Button>
                </div>
              </div>
            ) : (
              <div className="challenge-setup">
                <div className="challenge-row">
                  <span>Challenge Type</span>
                  <div className="challenge-pills">
                    {CHALLENGE_TYPES.map((ct) => (
                      <button
                        key={ct.id}
                        type="button"
                        className={`expense-mini-pill ${(noSpendChallenge.type || "no_unnecessary") === ct.id ? "is-active" : ""}`}
                        onClick={() => onUpdateNoSpendChallenge({ type: ct.id })}
                      >
                        {ct.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="challenge-row">
                  <span>Duration</span>
                  <div className="challenge-pills">
                    {[7, 14, 21, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`expense-mini-pill ${noSpendChallenge.durationDays === d ? "is-active" : ""}`}
                        onClick={() => onUpdateNoSpendChallenge({ durationDays: d })}
                      >
                        {d} days
                      </button>
                    ))}
                  </div>
                </div>

                <div className="challenge-row">
                  <span>Missed days allowed (grace)</span>
                  <div className="challenge-pills">
                    {[0, 1, 2, 3].map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`expense-mini-pill ${(noSpendChallenge.graceDaysAllowed ?? 2) === g ? "is-active" : ""}`}
                        onClick={() => onUpdateNoSpendChallenge({ graceDaysAllowed: g })}
                      >
                        {g} days
                      </button>
                    ))}
                  </div>
                </div>

                <div className="challenge-row">
                  <span>Essential categories (excluded)</span>
                  <div className="challenge-pills">
                    {CATEGORIES.map((c) => {
                      const excluded = (noSpendChallenge.excludedCategories || []).includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          className={`expense-mini-pill ${excluded ? "is-active" : ""}`}
                          onClick={() => {
                            const curr = noSpendChallenge.excludedCategories || [];
                            const next = excluded ? curr.filter((x) => x !== c.id) : [...curr, c.id];
                            onUpdateNoSpendChallenge({ excludedCategories: next });
                          }}
                        >
                          {c.icon} {c.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  onClick={() => {
                    onUpdateNoSpendChallenge({ active: true, paused: false, startDate: today });
                    flash("No-Spend Challenge started!");
                  }}
                >
                  Start {noSpendChallenge.durationDays}-Day Challenge
                </Button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

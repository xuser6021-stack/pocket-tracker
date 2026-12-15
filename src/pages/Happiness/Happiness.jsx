import { useMemo, useState } from "react";
import { Plus, Sparkles, Pause, Play, CheckCircle2, Archive, History, Trash2 } from "lucide-react";
import { HAPPINESS_GOAL_COLORS, HAPPINESS_GOAL_ICONS, WALLETS } from "../../types/index.js";
import { fmt, fmtPct } from "../../lib/format.js";
import { todayISO } from "../../lib/dates.js";
import { estimateGoalCompletion, goalProgress, summarizeHappinessGoals } from "../../lib/happiness.js";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import "./Happiness.css";

export function Happiness({
  goals,
  days,
  savings,
  walletStates,
  onCreateGoal,
  onUpdateGoal,
  onDeleteGoal,
  onContributeGoal,
  onWithdrawGoal,
  flash,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [draft, setDraft] = useState({
    name: "",
    icon: "✈️",
    color: "#22c55e",
    targetAmount: "",
    targetDate: "",
    priority: "high",
    description: "",
  });

  const [txModal, setTxModal] = useState(null); // { type: "deposit"|"withdrawal", goal }
  const [txAmount, setTxAmount] = useState("");
  const [txWallet, setTxWallet] = useState("happiness");
  const [txNote, setTxNote] = useState("");
  const [txError, setTxError] = useState("");

  const [historyGoalId, setHistoryGoalId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [celebrateId, setCelebrateId] = useState(null);

  const summary = useMemo(() => summarizeHappinessGoals(goals), [goals]);

  const openCreate = () => {
    setEditingGoal(null);
    setDraft({
      name: "",
      icon: "✈️",
      color: "#22c55e",
      targetAmount: "",
      targetDate: "",
      priority: "high",
      description: "",
    });
    setFormOpen(true);
  };

  const openEdit = (g) => {
    setEditingGoal(g);
    setDraft({
      name: g.name,
      icon: g.icon,
      color: g.color,
      targetAmount: String(g.targetAmount),
      targetDate: g.targetDate || "",
      priority: g.priority || "medium",
      description: g.description || "",
    });
    setFormOpen(true);
  };

  const saveGoal = () => {
    const target = Number(draft.targetAmount);
    if (!draft.name.trim() || !Number.isFinite(target) || target <= 0) {
      flash("Enter a goal name and a target above zero");
      return;
    }
    if (editingGoal) {
      onUpdateGoal(editingGoal.id, {
        name: draft.name.trim(),
        icon: draft.icon,
        color: draft.color,
        targetAmount: target,
        targetDate: draft.targetDate,
        priority: draft.priority,
        description: draft.description.trim(),
      });
      flash("Goal updated");
    } else {
      onCreateGoal({ ...draft, targetAmount: target });
      flash("Happiness goal created!");
    }
    setFormOpen(false);
  };

  const openTx = (type, goal) => {
    setTxModal({ type, goal });
    setTxAmount("");
    setTxWallet(type === "deposit" ? (walletStates.unallocatedHappiness > 0 ? "happiness" : "college") : "happiness");
    setTxNote("");
    setTxError("");
  };

  const submitTx = () => {
    const amt = parseFloat(txAmount);
    if (!txModal) return;
    if (txModal.type === "deposit") {
      const res = onContributeGoal(txModal.goal.id, { amount: amt, sourceWallet: txWallet, note: txNote });
      if (!res.ok) {
        setTxError(res.error);
        return;
      }
      if (res.justCompleted) {
        setCelebrateId(txModal.goal.id);
        setTimeout(() => setCelebrateId(null), 2200);
        flash(`🎉 Goal completed: ${txModal.goal.name}!`);
      } else {
        flash(`Added ${fmt(amt)} to ${txModal.goal.name}`);
      }
    } else {
      const res = onWithdrawGoal(txModal.goal.id, { amount: amt, toWallet: txWallet, note: txNote });
      if (!res.ok) {
        setTxError(res.error);
        return;
      }
      flash(`Withdrew ${fmt(amt)} from ${txModal.goal.name}`);
    }
    setTxModal(null);
  };

  const visibleGoals = [
    ...summary.active,
    ...summary.paused,
    ...summary.completed,
    ...(showArchived ? summary.archived : []),
  ];

  return (
    <div className="happiness-page">
      <header className="happiness-header">
        <div>
          <h1 className="happiness-title">Happiness Fund</h1>
          <p className="happiness-sub">Save for trips, passions &amp; experiences that make college unforgettable.</p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus size={15} /> New Goal
        </Button>
      </header>

      <section className="pt-card happiness-hero">
        <div className="happiness-hero-main">
          <div>
            <span>Happiness Pocket Balance</span>
            <strong>{fmt(walletStates.happinessBalance)}</strong>
          </div>
          <div className="happiness-hero-pills">
            <span>In Goals: <strong>{fmt(summary.totalSavedInGoals)}</strong></span>
            <span>Unallocated: <strong>{fmt(walletStates.unallocatedHappiness)}</strong></span>
            <span>Completed: <strong>{summary.completedCount}</strong></span>
          </div>
        </div>
      </section>

      {celebrateId && (
        <div className="pt-card happiness-celebration pt-celebrate">
          <Sparkles size={20} />
          <div>
            <strong>Goal Reached!</strong>
            <p>Every rupee you set aside brought you closer to something that genuinely makes you happy.</p>
          </div>
        </div>
      )}

      {visibleGoals.length === 0 ? (
        <EmptyState
          icon="🌟"
          title="No savings goals yet"
          subtitle="Start with a ₹10,000 independence fund or create a custom goal for a trip, gadget, or hobby."
          action={
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
              <Button
                onClick={() => {
                  onCreateGoal({
                    name: "First ₹10,000 Savings Goal",
                    icon: "🛡️",
                    color: "#22c55e",
                    targetAmount: 10000,
                    priority: "high",
                    description: "First milestone toward student financial independence",
                  });
                  flash("Created ₹10,000 Savings Goal!");
                }}
              >
                Start ₹10,000 Goal
              </Button>
              <Button variant="secondary" onClick={openCreate}><Plus size={15} /> Custom Goal</Button>
            </div>
          }
        />
      ) : (
        <div className="goals-list">
          {visibleGoals.map((g) => {
            const prog = goalProgress(g);
            const est = g.status === "active" ? estimateGoalCompletion(g, days, savings, todayISO()) : null;
            const isCelebrating = celebrateId === g.id;
            const showHist = historyGoalId === g.id;
            return (
              <section
                key={g.id}
                className={`pt-card goal-card ${g.status === "completed" ? "is-completed" : ""} ${g.status === "paused" ? "is-paused" : ""} ${isCelebrating ? "pt-celebrate" : ""}`}
              >
                <div className="goal-card-top">
                  <div className="goal-identity">
                    <span className="goal-icon-chip" style={{ background: `${g.color}22`, color: g.color }}>{g.icon}</span>
                    <div>
                      <div className="goal-name-row">
                        <h3>{g.name}</h3>
                        <span className={`goal-badge goal-badge--${g.status}`}>{g.status}</span>
                      </div>
                      {g.description && <p className="goal-desc">{g.description}</p>}
                      <small className="goal-meta">
                        Priority: {g.priority}
                        {g.targetDate ? ` · Target: ${g.targetDate}` : ""}
                        {est && est.daysNeeded > 0 ? ` · Est. completion: ${est.estimatedDate} (~${est.daysNeeded}d at current pace)` : ""}
                      </small>
                    </div>
                  </div>
                  <div className="goal-pct" style={{ color: g.color }}>{fmtPct(prog.pct)}</div>
                </div>

                <div className="goal-amounts">
                  <span>Saved <strong>{fmt(prog.saved)}</strong></span>
                  <span>Target <strong>{fmt(prog.target)}</strong></span>
                  <span>Remaining <strong>{fmt(prog.remaining)}</strong></span>
                </div>

                <div className="goal-progress-track">
                  <div className="goal-progress-fill" style={{ width: `${prog.pct}%`, background: g.color }} />
                </div>

                <div className="goal-milestones">
                  {[25, 50, 75, 100].map((m) => (
                    <span key={m} className={`goal-milestone ${prog.pct >= m ? "is-reached" : ""}`}>
                      {m}%
                    </span>
                  ))}
                </div>

                <div className="goal-actions">
                  {g.status !== "archived" && (
                    <>
                      <Button size="sm" onClick={() => openTx("deposit", g)}>+ Add Money</Button>
                      {prog.saved > 0 && (
                        <Button size="sm" variant="ghost" onClick={() => openTx("withdrawal", g)}>Withdraw</Button>
                      )}
                    </>
                  )}
                  <button type="button" className="goal-icon-btn" onClick={() => openEdit(g)} title="Edit goal">Edit</button>
                  {g.status === "active" && (
                    <button type="button" className="goal-icon-btn" onClick={() => onUpdateGoal(g.id, { status: "paused" })} title="Pause">
                      <Pause size={14} />
                    </button>
                  )}
                  {g.status === "paused" && (
                    <button type="button" className="goal-icon-btn" onClick={() => onUpdateGoal(g.id, { status: "active" })} title="Resume">
                      <Play size={14} />
                    </button>
                  )}
                  {g.status !== "completed" && g.status !== "archived" && (
                    <button
                      type="button"
                      className="goal-icon-btn"
                      onClick={() => {
                        onUpdateGoal(g.id, { status: "completed", completedAt: new Date().toISOString() });
                        setCelebrateId(g.id);
                        setTimeout(() => setCelebrateId(null), 2200);
                        flash(`🎉 Marked "${g.name}" completed!`);
                      }}
                      title="Mark completed"
                    >
                      <CheckCircle2 size={14} />
                    </button>
                  )}
                  {g.status === "completed" && (
                    <button
                      type="button"
                      className="goal-icon-btn"
                      onClick={() => { onUpdateGoal(g.id, { status: "archived" }); flash("Goal archived"); }}
                      title="Archive"
                    >
                      <Archive size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="goal-icon-btn"
                    onClick={() => setHistoryGoalId(showHist ? null : g.id)}
                    title="Contribution history"
                  >
                    <History size={14} />
                  </button>
                  <button
                    type="button"
                    className="goal-icon-btn goal-icon-btn--danger"
                    onClick={() => { onDeleteGoal(g.id); flash("Goal deleted"); }}
                    title="Delete goal"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {showHist && (
                  <div className="goal-history">
                    {(!g.contributions || g.contributions.length === 0) ? (
                      <p className="goal-history-empty">No contributions yet.</p>
                    ) : (
                      g.contributions.map((c) => (
                        <div key={c.id} className="goal-history-row">
                          <div>
                            <strong>{c.note || (c.type === "withdrawal" ? "Withdrawn" : "Added")}</strong>
                            <small>{c.date}</small>
                          </div>
                          <span className={c.type === "withdrawal" ? "text-danger" : "text-good"}>
                            {c.type === "withdrawal" ? `-${fmt(c.amount)}` : `+${fmt(c.amount)}`}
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

      {summary.archived.length > 0 && (
        <button type="button" className="goal-archive-toggle" onClick={() => setShowArchived(!showArchived)}>
          {showArchived ? "Hide" : "Show"} archived goals ({summary.archived.length})
        </button>
      )}

      {formOpen && (
        <div className="pt-dialog-overlay" onClick={() => setFormOpen(false)}>
          <div className="pt-dialog goal-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>{editingGoal ? "Edit Happiness Goal" : "Create Happiness Goal"}</h3>
            <div className="goal-form">
              <div className="goal-icon-picker">
                {HAPPINESS_GOAL_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    className={`goal-picker-chip ${draft.icon === ic ? "is-active" : ""}`}
                    onClick={() => setDraft({ ...draft, icon: ic })}
                  >
                    {ic}
                  </button>
                ))}
              </div>
              <div className="goal-color-picker">
                {HAPPINESS_GOAL_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    className={`goal-color-dot ${draft.color === col ? "is-active" : ""}`}
                    style={{ background: col }}
                    onClick={() => setDraft({ ...draft, color: col })}
                    aria-label={`Color ${col}`}
                  />
                ))}
              </div>
              <input
                type="text"
                placeholder="Goal name (e.g. Goa Trip with Friends)"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
              <div className="goal-form-row">
                <input
                  type="number"
                  min="1"
                  placeholder="Target ₹"
                  value={draft.targetAmount}
                  onChange={(e) => setDraft({ ...draft, targetAmount: e.target.value })}
                />
                <input
                  type="date"
                  value={draft.targetDate}
                  onChange={(e) => setDraft({ ...draft, targetDate: e.target.value })}
                />
              </div>
              <select value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })}>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
              <input
                type="text"
                placeholder="Why does this make you happy? (optional)"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>
            <div className="pt-dialog-actions">
              <Button variant="ghost" type="button" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="button" onClick={saveGoal}>{editingGoal ? "Save Changes" : "Create Goal"}</Button>
            </div>
          </div>
        </div>
      )}

      {txModal && (
        <div className="pt-dialog-overlay" onClick={() => setTxModal(null)}>
          <div className="pt-dialog goal-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>{txModal.type === "deposit" ? `Add to ${txModal.goal.name}` : `Withdraw from ${txModal.goal.name}`}</h3>
            <div className="goal-form">
              <input
                type="number"
                inputMode="decimal"
                min="1"
                placeholder="Amount ₹"
                value={txAmount}
                onChange={(e) => { setTxAmount(e.target.value); setTxError(""); }}
                autoFocus
              />
              <label className="goal-wallet-label">
                <span>{txModal.type === "deposit" ? "From Pocket" : "Move To Pocket"}</span>
                <select value={txWallet} onChange={(e) => { setTxWallet(e.target.value); setTxError(""); }}>
                  {WALLETS.map((w) => {
                    const bal =
                      w.id === "happiness" && txModal.type === "deposit"
                        ? walletStates.unallocatedHappiness
                        : walletStates.wallets[w.id]?.balance ?? 0;
                    return (
                      <option key={w.id} value={w.id}>
                        {w.icon} {w.shortName} ({fmt(bal)})
                      </option>
                    );
                  })}
                </select>
              </label>
              <input
                type="text"
                placeholder="Note (optional)"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
              />
              {txError && <div className="goal-error" role="alert">{txError}</div>}
            </div>
            <div className="pt-dialog-actions">
              <Button variant="ghost" type="button" onClick={() => setTxModal(null)}>Cancel</Button>
              <Button type="button" onClick={submitTx}>{txModal.type === "deposit" ? "Add Money" : "Withdraw"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

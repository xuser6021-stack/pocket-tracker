import { addDays, fromISO, toISO } from "./dates.js";
import { calculateSavingsSummary } from "./savings.js";

export const GOAL_MILESTONES = [25, 50, 75, 100];

export function goalSavedAmount(goal) {
  if (!goal || !Array.isArray(goal.contributions)) return 0;
  return Math.max(
    0,
    goal.contributions.reduce((sum, c) => sum + (c.type === "withdrawal" ? -c.amount : c.amount), 0)
  );
}

export function goalProgress(goal) {
  const saved = goalSavedAmount(goal);
  const target = Math.max(1, Number(goal?.targetAmount) || 1);
  const pct = Math.min(100, (saved / target) * 100);
  const remaining = Math.max(0, target - saved);
  const reachedMilestones = GOAL_MILESTONES.filter((m) => pct >= m);
  const nextMilestone = GOAL_MILESTONES.find((m) => pct < m) || null;
  return {
    saved,
    target,
    pct,
    remaining,
    isTargetMet: saved >= target,
    reachedMilestones,
    nextMilestone,
  };
}

export function summarizeHappinessGoals(goals) {
  const list = Array.isArray(goals) ? goals : [];
  const active = list.filter((g) => g.status === "active");
  const paused = list.filter((g) => g.status === "paused");
  const completed = list.filter((g) => g.status === "completed");
  const archived = list.filter((g) => g.status === "archived");

  const totalSavedInGoals = list
    .filter((g) => g.status !== "archived")
    .reduce((sum, g) => sum + goalSavedAmount(g), 0);

  return {
    active,
    paused,
    completed,
    archived,
    totalSavedInGoals,
    completedCount: completed.length + archived.length,
  };
}

/**
 * Estimate goal completion date strictly from actual savings history (last 30 days).
 * Returns null if there is not enough actual savings history yet.
 */
export function estimateGoalCompletion(goal, days, savings, todayIso) {
  const prog = goalProgress(goal);
  if (prog.isTargetMet) return { daysNeeded: 0, estimatedDate: todayIso };

  const refDate = fromISO(todayIso);
  const last30 = Array.from({ length: 30 }, (_, i) => toISO(addDays(refDate, -i)));
  const activeCount = last30.filter((d) => days?.[d]).length;
  if (activeCount === 0) return null;

  const savNet = calculateSavingsSummary(savings, last30).netChange;
  const allocNet = last30.reduce((sum, iso) => {
    const day = days?.[iso];
    if (!day || !Array.isArray(day.incomes)) return sum;
    return sum + day.incomes.reduce((s, inc) => s + (Number(inc.allocations?.savings) || 0) + (Number(inc.allocations?.happiness) || 0), 0);
  }, 0);

  const totalSaved30 = savNet + allocNet;
  if (totalSaved30 <= 0) return null;

  const dailyRate = totalSaved30 / 30;
  const daysNeeded = Math.ceil(prog.remaining / dailyRate);
  if (!Number.isFinite(daysNeeded) || daysNeeded > 3650) return null;

  return {
    daysNeeded,
    estimatedDate: toISO(addDays(refDate, daysNeeded)),
  };
}

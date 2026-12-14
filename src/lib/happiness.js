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

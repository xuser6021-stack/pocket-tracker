import test from "node:test";
import assert from "node:assert/strict";
import { migrateAppData } from "../src/lib/migration.js";
import { buildSavingsAssistant, evaluateAllowanceDay, evaluateSmartWarnings } from "../src/lib/studentPlanner.js";
import { evaluateNoSpendChallenge } from "../src/lib/awareness.js";
import { estimateGoalCompletion } from "../src/lib/happiness.js";

test("v2 data migrates cleanly to v3 preserving checkins and adding default allowancePlan", () => {
  const v2 = {
    version: 2,
    days: { "2026-12-01": { received: 150, expenses: [] } },
    savings: [],
    happinessGoals: [{ id: "g1", name: "Trip", targetAmount: 5000, contributions: [] }],
  };
  const m = migrateAppData(v2);
  assert.equal(m.version, 3);
  assert.equal(m.allowancePlan.dailyCollegeAllowance, 150);
  assert.equal(m.allowancePlan.dailySpendingLimit, 80);
  assert.equal(m.happinessGoals[0].name, "Trip");
  assert.deepEqual(m.checkins, {});
});

test("allowance planner separates planned savings from actual savings and respects weekend/holiday modes", () => {
  const days = {
    "2026-12-14": { received: 0, expenses: [{ id: "1", amount: 50, category: "snacks", note: "Tea", timestamp: "2026-12-14T10:00:00Z" }] },
  };
  const plan = { dailyCollegeAllowance: 150, dailySpendingLimit: 80, monthlyAdditionalIncome: 1000, dayModes: { "2026-12-14": "college" } };
  const evalCollege = evaluateAllowanceDay(days, [], plan, "2026-12-14");
  assert.equal(evalCollege.suggestedDailySavings, 70);
  assert.equal(evalCollege.todayActualSaved, 0); // planned savings NOT counted as actual
  assert.equal(evalCollege.remainingSpendingBalance, 30);

  const holidayPlan = { ...plan, dayModes: { "2026-12-14": "holiday" } };
  const evalHoliday = evaluateAllowanceDay(days, [], holidayPlan, "2026-12-14");
  assert.equal(evalHoliday.plannedAllowance, 0);
  assert.equal(evalHoliday.suggestedDailySavings, 0);
});

test("savings assistant never recommends saving money needed for essentials", () => {
  const days = {
    "2026-12-12": { received: 150, expenses: [{ id: "1", amount: 140, category: "transport", note: "Bus pass", timestamp: "2026-12-12T10:00:00Z" }] },
    "2026-12-13": { received: 150, expenses: [{ id: "2", amount: 140, category: "food", note: "Lunch", timestamp: "2026-12-13T10:00:00Z" }] },
    "2026-12-14": { received: 150, expenses: [{ id: "3", amount: 140, category: "study", note: "Book", timestamp: "2026-12-14T10:00:00Z" }] },
  };
  const assistant = buildSavingsAssistant(days, [], { dailyCollegeAllowance: 150, dailySpendingLimit: 80, monthlyAdditionalIncome: 1000 }, "2026-12-14");
  assert.ok(assistant.recommendedDaily <= 10);
});

test("smart spending warnings trigger on daily limit exceeded and regret spike", () => {
  const days = {
    "2026-12-14": {
      received: 150,
      expenses: [
        { id: "1", amount: 100, category: "snacks", worthIt: "regret", note: "Impulse", timestamp: "2026-12-14T12:00:00Z" },
      ],
    },
  };
  const warnings = evaluateSmartWarnings({
    days,
    savings: [],
    allowancePlan: { dailyCollegeAllowance: 150, dailySpendingLimit: 80 },
    transportSettings: { monthlyBudget: 0 },
    yearlyTargets: { "2026": 12000 },
    todayIso: "2026-12-14",
  });
  assert.ok(warnings.some((w) => w.id === "daily-limit"));
  assert.ok(warnings.some((w) => w.id === "regret-increase"));
});

test("savings challenge grace days allow missed days without resetting streak", () => {
  const days = {
    "2026-12-12": { received: 150, expenses: [] },
    "2026-12-13": { received: 150, expenses: [{ id: "1", amount: 120, category: "entertainment", note: "Movie", timestamp: "2026-12-13T15:00:00Z" }] },
    "2026-12-14": { received: 150, expenses: [] },
  };
  const res = evaluateNoSpendChallenge(
    days,
    { active: true, type: "no_unnecessary", startDate: "2026-12-12", durationDays: 7, graceDaysAllowed: 1, excludedCategories: ["transport", "food", "study"], estimatedDailySpend: 100 },
    "2026-12-14"
  );
  assert.equal(res.completedDays, 2);
  assert.equal(res.missedDays, 1);
  assert.equal(res.streak, 2);
});

test("goal completion date estimates strictly from actual savings history", () => {
  const goal = { id: "g1", targetAmount: 3000, contributions: [{ id: "c1", type: "deposit", amount: 1500 }] };
  const days = {
    "2026-12-14": { received: 200, expenses: [] },
  };
  const savings = [
    { id: "s1", type: "deposit", amount: 1500, date: "2026-12-14", createdAt: "2026-12-14T10:00:00Z" },
  ];
  const est = estimateGoalCompletion(goal, days, savings, "2026-12-14");
  assert.ok(est && est.daysNeeded === 30);
  assert.equal(estimateGoalCompletion(goal, {}, [], "2026-12-14"), null);
});

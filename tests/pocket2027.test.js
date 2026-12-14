import test from "node:test";
import assert from "node:assert/strict";
import { migrateAppData } from "../src/lib/migration.js";
import { calculateWalletStates, validateWalletTransfer } from "../src/lib/wallets.js";
import { compareJourney, getTransportStats } from "../src/lib/transport.js";
import { goalProgress } from "../src/lib/happiness.js";
import { evaluateBudgets } from "../src/lib/budgets.js";
import { analyzeWorthIt, detectMoneyLeaks } from "../src/lib/awareness.js";

test("v1 backup migrates non-destructively to v2 with happinessGoals", () => {
  const v1 = {
    version: 1,
    days: {
      "2026-08-09": {
        received: 200,
        expenses: [{ id: "e1", amount: 50, note: "Bus", category: "transport", timestamp: "2026-08-09T10:00:00.000Z" }],
      },
    },
    savings: [{ id: "s1", type: "automatic", amount: 150, date: "2026-08-09", sourceDay: "2026-08-09", createdAt: "2026-08-09T10:00:00.000Z" }],
    savingsGoal: { name: "Goa Trip", target: 5000 },
  };

  const migrated = migrateAppData(v1);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.days["2026-08-09"].received, 200);
  assert.equal(migrated.days["2026-08-09"].expenses.length, 1);
  assert.equal(migrated.happinessGoals.length, 1);
  assert.equal(migrated.happinessGoals[0].name, "Goa Trip");
  assert.equal(migrated.happinessGoals[0].targetAmount, 5000);
});

test("four wallets reconcile without double counting across income allocations, expenses, and internal transfers", () => {
  const data = {
    days: {
      "2027-01-10": {
        received: 200,
        incomes: [
          {
            id: "i1",
            amount: 200,
            source: "college_day",
            note: "Allowance",
            allocations: { college: 100, enjoyment: 30, savings: 40, happiness: 30 },
            timestamp: "2027-01-10T09:00:00.000Z",
          },
        ],
        expenses: [
          { id: "e1", amount: 30, note: "Bus", category: "transport", walletId: "college", timestamp: "2027-01-10T10:00:00.000Z" },
          { id: "e2", amount: 20, note: "Movie", category: "entertainment", walletId: "enjoyment", timestamp: "2027-01-10T15:00:00.000Z" },
        ],
      },
    },
    savings: [],
    walletTransfers: [
      { id: "t1", fromWallet: "college", toWallet: "happiness", amount: 20, date: "2027-01-10", note: "Extra", createdAt: "2027-01-10T18:00:00.000Z" },
    ],
    happinessGoals: [],
  };

  const ws = calculateWalletStates(data);
  assert.equal(ws.wallets.college.balance, 50); // 100 - 30 - 20
  assert.equal(ws.wallets.enjoyment.balance, 10); // 30 - 20
  assert.equal(ws.wallets.savings.balance, 40);
  assert.equal(ws.wallets.happiness.balance, 50); // 30 + 20
  assert.equal(ws.availableMoney, 60);
  assert.equal(ws.totalNetWorth, 150); // 200 received - 50 spent
  assert.equal(validateWalletTransfer("enjoyment", "savings", 50, ws), "Insufficient balance in Enjoyment Wallet");
  assert.equal(validateWalletTransfer("college", "college", 10, ws), "Source and destination pockets must be different");
});

test("transport comparator and stats calculate petrol vs bus savings", () => {
  const settings = { petrolPricePerLitre: 100, vehicleMileageKmPerLitre: 50, defaultBusFare: 20, monthlyBudget: 500 };
  const cmp = compareJourney({ distanceKm: 15, busFare: 20, settings });
  assert.equal(cmp.bus, 20);
  assert.equal(cmp.petrol, 30); // (15 / 50) * 100
  assert.equal(cmp.savingsWithBus, 10);

  const days = {
    "2027-01-10": {
      received: 200,
      expenses: [
        { id: "1", amount: 30, category: "transport", transportMode: "bus", note: "College bus", timestamp: "2027-01-10T08:00:00.000Z" },
        { id: "2", amount: 100, category: "transport", transportMode: "petrol", note: "Bike fuel", timestamp: "2027-01-10T12:00:00.000Z" },
      ],
    },
  };
  const stats = getTransportStats(days, ["2027-01-10"]);
  assert.equal(stats.busTotal, 30);
  assert.equal(stats.petrolTotal, 100);
  assert.equal(stats.totalCount, 2);
});

test("happiness goal progress and milestones compute accurately", () => {
  const goal = {
    id: "g1",
    name: "Guitar",
    targetAmount: 4000,
    contributions: [
      { id: "c1", type: "deposit", amount: 2500, date: "2027-01-05" },
      { id: "c2", type: "withdrawal", amount: 500, date: "2027-01-06" },
    ],
  };
  const prog = goalProgress(goal);
  assert.equal(prog.saved, 2000);
  assert.equal(prog.pct, 50);
  assert.deepEqual(prog.reachedMilestones, [25, 50]);
  assert.equal(prog.nextMilestone, 75);
});

test("budgets, worth-it analysis, and money leak detector work from actual records", () => {
  const days = {
    "2027-01-10": {
      received: 200,
      expenses: [
        { id: "1", amount: 50, category: "snacks", worthIt: "regret", note: "Samosa", timestamp: "2027-01-10T11:00:00.000Z" },
        { id: "2", amount: 60, category: "snacks", worthIt: "worth_it", note: "Coffee", timestamp: "2027-01-10T16:00:00.000Z" },
      ],
    },
  };
  const worth = analyzeWorthIt(days, ["2027-01-10"]);
  assert.equal(worth.regret.amount, 50);
  assert.equal(worth.worth_it.amount, 60);

  const leaks = detectMoneyLeaks(days, "2027-01-10");
  assert.equal(leaks.length, 1);
  assert.equal(leaks[0].weeklyTotal, 110);
  assert.equal(leaks[0].fourWeekEstimate, 440);

  const evalRes = evaluateBudgets(days, { daily: 100, weekly: 0, monthly: 0, categories: { snacks: 100 }, warningThresholds: { gentle: 70, warning: 90, reached: 100 } }, new Date("2027-01-10T12:00:00"));
  assert.ok(evalRes.alerts.length >= 1);
});

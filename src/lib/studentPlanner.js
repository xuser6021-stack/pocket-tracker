import { addDays, fromISO, monthDates, toISO } from "./dates.js";
import { aggregate, categoryTotals, daySpent } from "./calculations.js";
import { calculateSavingsSummary } from "./savings.js";
import { buildTransportDashboard } from "./transport.js";
import { fmt } from "./format.js";

const ESSENTIAL_CATEGORIES = new Set(["transport", "food", "study"]);

export function resolveDayMode(allowancePlan, iso) {
  const explicit = allowancePlan?.dayModes?.[iso];
  if (explicit === "college" || explicit === "weekend" || explicit === "holiday") return explicit;
  const dow = fromISO(iso).getDay();
  return dow === 0 || dow === 6 ? "weekend" : "college";
}

export function actualSavingsForDates(days, savings, dates) {
  const savSummary = calculateSavingsSummary(savings, dates);
  const allocated = (dates || []).reduce((sum, iso) => {
    const day = days?.[iso];
    if (!day || !Array.isArray(day.incomes)) return sum;
    return sum + day.incomes.reduce((s, inc) => s + (Number(inc.allocations?.savings) || 0), 0);
  }, 0);
  return savSummary.netChange + allocated;
}

/**
 * Evaluate today's Smart Student Allowance Plan.
 * Never assumes an allowance was received and never counts planned savings as actual savings.
 */
export function evaluateAllowanceDay(days, savings, allowancePlan, todayIso) {
  const plan = allowancePlan || { dailyCollegeAllowance: 150, dailySpendingLimit: 80, monthlyAdditionalIncome: 1000, dayModes: {} };
  const mode = resolveDayMode(plan, todayIso);
  const isCollegeDay = mode === "college";

  const plannedAllowance = isCollegeDay ? Math.max(0, Number(plan.dailyCollegeAllowance) || 0) : 0;
  const dailyLimit = Math.max(0, Number(plan.dailySpendingLimit) || 0);
  const suggestedDailySavings = isCollegeDay ? Math.max(0, plannedAllowance - dailyLimit) : 0;

  const todayDay = days?.[todayIso];
  const todayReceived = todayDay?.received || 0;
  const todaySpent = daySpent(todayDay);
  const todayActualSaved = actualSavingsForDates(days, savings, [todayIso]);

  const remainingSpendingBalance = dailyLimit > 0 ? dailyLimit - todaySpent : null;

  return {
    mode,
    isCollegeDay,
    plannedAllowance,
    dailyLimit,
    suggestedDailySavings,
    monthlyAdditionalIncome: Math.max(0, Number(plan.monthlyAdditionalIncome) || 0),
    todayReceived,
    todaySpent,
    todayActualSaved,
    remainingSpendingBalance,
    overDailyLimit: dailyLimit > 0 && todaySpent > dailyLimit,
    plannedVsActualGap: suggestedDailySavings - todayActualSaved,
  };
}

/**
 * Smart Savings Assistant:
 * Recommends realistic savings based on actual income & essential expenses only.
 */
export function buildSavingsAssistant(days, savings, allowancePlan, todayIso) {
  const refDate = fromISO(todayIso);
  const last30 = Array.from({ length: 30 }, (_, i) => toISO(addDays(refDate, -i)));
  const activeDates = last30.filter((d) => days?.[d]);

  const totals = aggregate(days, last30);
  const actualSaved30 = actualSavingsForDates(days, savings, last30);

  let essentialSpent = 0;
  let discretionarySpent = 0;
  let regretCount = 0;
  let regretAmount = 0;
  let snacksAmount = 0;
  let snacksCount = 0;

  for (const iso of activeDates) {
    const day = days[iso];
    for (const exp of day.expenses || []) {
      if (ESSENTIAL_CATEGORIES.has(exp.category)) {
        essentialSpent += exp.amount;
      } else {
        discretionarySpent += exp.amount;
      }
      if (exp.worthIt === "regret") {
        regretCount += 1;
        regretAmount += exp.amount;
      }
      if (exp.category === "snacks") {
        snacksCount += 1;
        snacksAmount += exp.amount;
      }
    }
  }

  const activeCount = Math.max(1, activeDates.length);
  const avgDailyIncome = totals.received / activeCount;
  const avgDailyEssential = essentialSpent / activeCount;
  // Never recommend saving money needed for essential expenses
  const safeDailyRoom = Math.max(0, avgDailyIncome - avgDailyEssential);
  const planDailyPotential = Math.max(
    0,
    (Number(allowancePlan?.dailyCollegeAllowance) || 0) - (Number(allowancePlan?.dailySpendingLimit) || 0)
  );

  // If user has recorded income/expense history, blend safely with essential floor; otherwise use plan as estimate
  const recommendedDaily =
    activeDates.length >= 3 && totals.received > 0
      ? Math.round(Math.min(safeDailyRoom * 0.7, Math.max(planDailyPotential, safeDailyRoom * 0.5)))
      : planDailyPotential;

  const suggestions = [];
  if (snacksCount >= 3 && snacksAmount > 0) {
    suggestions.push(`Canteen & snacks totaled ${fmt(snacksAmount)} in the last 30 days (${snacksCount} times). Trimming 1–2 trips a week could free up ${fmt(Math.round(snacksAmount * 0.25))}/month.`);
  }
  if (regretCount > 0) {
    suggestions.push(`You marked ${regretCount} purchase${regretCount > 1 ? "s" : ""} (${fmt(regretAmount)}) as "Regret it". Pausing for 10 minutes before impulse buys can protect your savings.`);
  }
  if (discretionarySpent > essentialSpent && totals.spent > 0) {
    suggestions.push(`Non-essential spending (${fmt(discretionarySpent)}) is higher than essentials (${fmt(essentialSpent)}) this month. Try shifting ₹20–₹30/day to your Savings Wallet.`);
  }
  if (suggestions.length === 0 && totals.spent > 0) {
    suggestions.push("Your spending is well-balanced around essentials. Keep logging daily to sharpen your personalized forecast.");
  }

  const collegeDaysPerMonth = 22;
  const monthlyPotential = recommendedDaily * collegeDaysPerMonth + Math.round((Number(allowancePlan?.monthlyAdditionalIncome) || 0) * 0.3);

  return {
    hasHistory: activeDates.length > 0 && (totals.received > 0 || totals.spent > 0),
    recommendedDaily,
    essentialSpent30: essentialSpent,
    discretionarySpent30: discretionarySpent,
    actualSaved30,
    plannedMonthly30: planDailyPotential * collegeDaysPerMonth,
    potential: {
      daily: recommendedDaily,
      weekly: recommendedDaily * 5,
      monthly: monthlyPotential,
      yearly: monthlyPotential * 12,
    },
    suggestions,
  };
}

/**
 * Friendly, non-judgmental Smart Spending Warnings.
 */
export function evaluateSmartWarnings({ days, savings, allowancePlan, transportSettings, yearlyTargets, todayIso }) {
  const warnings = [];
  const refDate = fromISO(todayIso);
  const todayDay = days?.[todayIso];
  const todaySpent = daySpent(todayDay);
  const dailyLimit = Number(allowancePlan?.dailySpendingLimit) || 0;

  if (dailyLimit > 0 && todaySpent > dailyLimit) {
    warnings.push({
      id: "daily-limit",
      tone: "warn",
      title: "Daily spending limit crossed",
      message: `You've spent ${fmt(todaySpent)} today against your ${fmt(dailyLimit)} limit. Tomorrow is a fresh start.`,
    });
  }

  // Compare this week's snacks/canteen vs last week
  const thisWeek = Array.from({ length: 7 }, (_, i) => toISO(addDays(refDate, -i)));
  const prevWeek = Array.from({ length: 7 }, (_, i) => toISO(addDays(refDate, -7 - i)));
  const thisSnacks = categoryTotals(days, thisWeek).find((c) => c.category === "snacks")?.amount || 0;
  const prevSnacks = categoryTotals(days, prevWeek).find((c) => c.category === "snacks")?.amount || 0;
  if (thisSnacks > 100 && prevSnacks > 0 && thisSnacks > prevSnacks * 1.25) {
    warnings.push({
      id: "canteen-spike",
      tone: "gentle",
      title: "Canteen & snacks ticked up",
      message: `Snacks & drinks are ${fmt(thisSnacks)} this week (up from ${fmt(prevSnacks)} last week).`,
    });
  }

  // Transport budget check
  const trDash = buildTransportDashboard(days, transportSettings, refDate);
  if (trDash.overBudget) {
    warnings.push({
      id: "transport-budget",
      tone: "warn",
      title: "Transport budget exceeded",
      message: `Transport is at ${fmt(trDash.month.totalSpent)} this month (budget: ${fmt(trDash.budget)}).`,
    });
  }

  // Unnecessary / regret spending increase
  const countRegret = (dates) =>
    dates.reduce((sum, d) => sum + (days?.[d]?.expenses || []).filter((e) => e.worthIt === "regret").reduce((s, e) => s + e.amount, 0), 0);
  const thisRegret = countRegret(thisWeek);
  const prevRegret = countRegret(prevWeek);
  if (thisRegret > 0 && thisRegret > prevRegret) {
    warnings.push({
      id: "regret-increase",
      tone: "gentle",
      title: "Unplanned purchases crept up",
      message: `You tagged ${fmt(thisRegret)} as "Regret it" in the last 7 days. Checking in before impulse buys can help.`,
    });
  }

  // Monthly savings pace vs target
  const year = refDate.getFullYear();
  const yearlyTarget = Number(yearlyTargets?.[String(year)]) || 0;
  if (yearlyTarget > 0) {
    const monthlyTarget = yearlyTarget / 12;
    const mDates = monthDates(year, refDate.getMonth()).filter((d) => d <= todayIso);
    const mSaved = actualSavingsForDates(days, savings, mDates);
    const dayOfMonth = refDate.getDate();
    if (dayOfMonth >= 15 && mSaved < monthlyTarget * 0.4) {
      warnings.push({
        id: "monthly-savings-pace",
        tone: "gentle",
        title: "Savings pace is a bit behind",
        message: `You've saved ${fmt(mSaved)} this month toward a ${fmt(monthlyTarget)} monthly pace. Even small transfers help.`,
      });
    }
  }

  return warnings;
}

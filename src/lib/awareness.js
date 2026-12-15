import { CATEGORY_MAP, DEFAULT_CATEGORY, WORTH_IT_OPTIONS } from "../types/index.js";
import { addDays, toISO } from "./dates.js";
import { fmt } from "./format.js";

export function analyzeWorthIt(days, dates) {
  const summary = {
    worth_it: { count: 0, amount: 0 },
    necessary: { count: 0, amount: 0 },
    regret: { count: 0, amount: 0 },
    unsure: { count: 0, amount: 0 },
    untagged: { count: 0, amount: 0 },
    totalTagged: 0,
    totalAmount: 0,
    regretItems: [],
    worthItItems: [],
  };

  for (const iso of dates) {
    const day = days[iso];
    if (!day) continue;
    for (const exp of day.expenses || []) {
      summary.totalAmount += exp.amount;
      const tag = exp.worthIt;
      if (tag && summary[tag]) {
        summary[tag].count += 1;
        summary[tag].amount += exp.amount;
        summary.totalTagged += 1;
        if (tag === "regret") summary.regretItems.push({ ...exp, date: iso });
        if (tag === "worth_it") summary.worthItItems.push({ ...exp, date: iso });
      } else {
        summary.untagged.count += 1;
        summary.untagged.amount += exp.amount;
      }
    }
  }

  summary.options = WORTH_IT_OPTIONS.map((opt) => ({
    ...opt,
    ...summary[opt.id],
    pct: summary.totalAmount > 0 ? (summary[opt.id].amount / summary.totalAmount) * 100 : 0,
  }));

  return summary;
}

/**
 * Money Leak Detector: finds repeated small purchases in the last 7 days
 * and shows a 4-week estimate (clearly labeled as an estimate, never shaming).
 */
export function detectMoneyLeaks(days, todayIso) {
  const todayDate = new Date(`${todayIso}T00:00:00`);
  const last7 = Array.from({ length: 7 }, (_, i) => toISO(addDays(todayDate, -i)));

  const smallByCategory = {};
  for (const iso of last7) {
    const day = days[iso];
    if (!day) continue;
    for (const exp of day.expenses || []) {
      if (exp.amount > 0 && exp.amount <= 150) {
        const key = exp.category || DEFAULT_CATEGORY;
        if (!smallByCategory[key]) smallByCategory[key] = { category: key, count: 0, total: 0 };
        smallByCategory[key].count += 1;
        smallByCategory[key].total += exp.amount;
      }
    }
  }

  return Object.values(smallByCategory)
    .filter((item) => item.count >= 2 && item.total >= 60)
    .sort((a, b) => b.total - a.total)
    .slice(0, 3)
    .map((item) => {
      const cat = CATEGORY_MAP[item.category] || CATEGORY_MAP[DEFAULT_CATEGORY];
      return {
        category: item.category,
        label: cat.label,
        icon: cat.icon,
        weeklyCount: item.count,
        weeklyTotal: item.total,
        fourWeekEstimate: item.total * 4,
      };
    });
}

/**
 * Evaluate Savings Streak & Challenge progress strictly from recorded days.
 * Supports graceDaysAllowed so missed days don't wipe out all progress.
 */
export function evaluateNoSpendChallenge(days, challenge, todayIso, allowancePlan) {
  if (!challenge || !challenge.active || !challenge.startDate) {
    return {
      active: false,
      type: challenge?.type || "no_unnecessary",
      completedDays: 0,
      missedDays: 0,
      streak: 0,
      retainedEstimate: 0,
      progressPct: 0,
      todaySuccess: false,
    };
  }

  const type = challenge.type || "no_unnecessary";
  const excluded = new Set(challenge.excludedCategories || []);
  const start = new Date(`${challenge.startDate}T00:00:00`);
  const duration = Math.max(1, Number(challenge.durationDays) || 7);
  const graceRaw = Number(challenge.graceDaysAllowed);
  const graceAllowed = challenge.graceDaysAllowed !== undefined && Number.isFinite(graceRaw) ? Math.max(0, graceRaw) : 2;
  const dailyLimit = Number(allowancePlan?.dailySpendingLimit) || 80;

  let completedDays = 0;
  let missedDays = 0;
  let graceUsed = 0;
  let streak = 0;
  let todaySuccess = false;

  for (let i = 0; i < duration; i++) {
    const iso = toISO(addDays(start, i));
    if (iso > todayIso) break;
    const day = days[iso];
    if (!day) continue;

    let succeeded = false;
    const expenses = day.expenses || [];
    const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);

    if (type === "daily_savings") {
      succeeded = totalSpent <= dailyLimit || day.received - totalSpent > 0;
    } else if (type === "weekly_savings" || type === "monthly_savings") {
      succeeded = day.received - totalSpent >= 0;
    } else {
      const nonExcludedSpent = expenses
        .filter((e) => !excluded.has(e.category))
        .reduce((s, e) => s + e.amount, 0);
      succeeded = nonExcludedSpent === 0;
    }

    if (succeeded) {
      completedDays += 1;
      streak += 1;
      if (iso === todayIso) todaySuccess = true;
    } else {
      missedDays += 1;
      if (graceUsed < graceAllowed) {
        graceUsed += 1;
      } else {
        streak = 0;
      }
    }
  }

  const retainedEstimate = completedDays * (Number(challenge.estimatedDailySpend) || 100);
  const progressPct = Math.min(100, (completedDays / duration) * 100);

  return {
    active: true,
    type,
    paused: Boolean(challenge.paused),
    durationDays: duration,
    completedDays,
    missedDays,
    graceUsed,
    graceAllowed,
    streak,
    retainedEstimate,
    progressPct,
    todaySuccess,
  };
}

/**
 * Generate a natural-language weekly summary strictly from actual stored data.
 */
export function buildWeeklyNarrative({ totals, topCat, transportStats, savingsNet, worthIt }) {
  if (!totals || (totals.received === 0 && totals.spent === 0)) {
    return null;
  }

  const parts = [];
  parts.push(`This week you received ${fmt(totals.received)} and spent ${fmt(totals.spent)}.`);

  if (topCat) {
    const cat = CATEGORY_MAP[topCat.category] || CATEGORY_MAP[DEFAULT_CATEGORY];
    parts.push(`Your largest expense category was ${cat.label} (${fmt(topCat.amount)}).`);
  }

  if (savingsNet > 0) {
    parts.push(`You added ${fmt(savingsNet)} to your savings.`);
  } else if (totals.saved > 0) {
    parts.push(`You kept ${fmt(totals.saved)} unspent.`);
  }

  if (transportStats && transportStats.petrolTotal > transportStats.busTotal && transportStats.petrolCount > 0) {
    parts.push(
      `Petrol cost ${fmt(transportStats.petrolTotal)} across ${transportStats.petrolCount} trip${transportStats.petrolCount > 1 ? "s" : ""}.`
    );
  }

  if (worthIt && worthIt.worth_it.count > 0) {
    parts.push(`${worthIt.worth_it.count} expense${worthIt.worth_it.count > 1 ? "s were" : " was"} marked "Worth it ❤️".`);
  }

  return parts.join(" ");
}

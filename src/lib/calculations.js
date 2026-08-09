// Every screen in the app must agree on these numbers, so all of them
// route through this file rather than recomputing sums locally.

/** Sum of a single day's expenses. */
export function daySpent(day) {
  if (!day) return 0;
  return day.expenses.reduce((sum, e) => sum + e.amount, 0);
}

/** received - spent for one day. Can be negative (overspent). */
export function daySaved(day) {
  if (!day) return 0;
  return day.received - daySpent(day);
}

/** Never NaN/Infinity: 0% when nothing was received yet. */
export function savingsRate(received, spent) {
  if (!received) return 0;
  return ((received - spent) / received) * 100;
}

/**
 * Aggregate totals across a list of local YYYY-MM-DD dates.
 * Missing days (no record) simply contribute zero.
 */
export function aggregate(days, dates) {
  let received = 0;
  let spent = 0;
  let activeDays = 0;
  let noSpendDays = 0;
  dates.forEach((iso) => {
    const day = days[iso];
    if (!day) return;
    const s = daySpent(day);
    received += day.received;
    spent += s;
    if (day.received > 0 || s > 0) activeDays += 1;
    if (day.received > 0 && s === 0) noSpendDays += 1;
  });
  const saved = received - spent;
  return { received, spent, saved, rate: savingsRate(received, spent), activeDays, noSpendDays };
}

/** Category totals across a set of dates, sorted highest first. */
export function categoryTotals(days, dates) {
  const totals = {};
  let grandTotal = 0;
  dates.forEach((iso) => {
    const day = days[iso];
    if (!day) return;
    day.expenses.forEach((e) => {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
      grandTotal += e.amount;
    });
  });
  return Object.entries(totals)
    .map(([category, amount]) => ({ category, amount, pct: grandTotal ? (amount / grandTotal) * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

/** All expenses across a set of dates, each tagged with its date, newest first. */
export function expensesInRange(days, dates) {
  const all = [];
  dates.forEach((iso) => {
    const day = days[iso];
    if (!day) return;
    day.expenses.forEach((e) => all.push({ ...e, date: iso }));
  });
  return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

/**
 * Useful, non-invented insights for a date range. Returns null fields
 * when there isn't enough data rather than fabricating a number.
 */
export function buildInsights(days, dates) {
  const withData = dates.filter((d) => days[d]);
  if (withData.length === 0) return null;

  let highestSpendDay = null;
  let bestSaveDay = null;
  let biggestExpense = null;
  let totalSpent = 0;
  let totalSaved = 0;
  let noSpendDays = 0;
  let daysWithReceived = 0;

  withData.forEach((iso) => {
    const day = days[iso];
    const spent = daySpent(day);
    const saved = daySaved(day);
    totalSpent += spent;
    totalSaved += saved;
    if (day.received > 0) daysWithReceived += 1;
    if (day.received > 0 && spent === 0) noSpendDays += 1;

    if (!highestSpendDay || spent > highestSpendDay.amount) highestSpendDay = { date: iso, amount: spent };
    if (!bestSaveDay || saved > bestSaveDay.amount) bestSaveDay = { date: iso, amount: saved };

    day.expenses.forEach((e) => {
      if (!biggestExpense || e.amount > biggestExpense.amount) {
        biggestExpense = { date: iso, amount: e.amount, note: e.note, category: e.category };
      }
    });
  });

  return {
    highestSpendDay: highestSpendDay && highestSpendDay.amount > 0 ? highestSpendDay : null,
    bestSaveDay,
    biggestExpense,
    avgSpentPerDay: daysWithReceived ? totalSpent / daysWithReceived : 0,
    avgSavedPerDay: daysWithReceived ? totalSaved / daysWithReceived : 0,
    noSpendDays,
  };
}

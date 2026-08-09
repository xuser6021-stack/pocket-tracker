// Every screen that touches the Savings Wallet must agree on these
// numbers, so — same convention as calculations.js — they all route
// through this file rather than recomputing sums locally.

import { fmt } from "./format.js";

export const AUTOMATIC_DESCRIPTION = "Automatic daily saving";
export const SHORTFALL_DESCRIPTION = "Covered daily shortfall";

function signedAmount(t) {
  switch (t.type) {
    case "withdrawal":
    case "shortfall_coverage":
      return -t.amount;
    case "reversal":
      return t.amount;
    default:
      return t.amount;
  }
}

function isPositiveContribution(t) {
  return t.type === "automatic" || t.type === "deposit" || t.type === "reversal";
}

function isWithdrawalContribution(t) {
  return t.type === "withdrawal" || t.type === "shortfall_coverage";
}

export function calculateDailyRemaining(day) {
  if (!day) return 0;
  const received = Number(day.received) || 0;
  const expenses = Array.isArray(day.expenses) ? day.expenses : [];
  const spent = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  return received - spent;
}

export function calculateAutomaticSavings(day) {
  return Math.max(calculateDailyRemaining(day), 0);
}

export function calculateShortfall(day) {
  return Math.max(-calculateDailyRemaining(day), 0);
}

/**
 * Current Savings Wallet balance, computed from the complete persisted
 * transaction history (never from just the visible page).
 * @param {import("../types/index.js").SavingsTransaction[]} transactions
 */
export function calculateSavingsBalance(transactions) {
  return (transactions || []).reduce((sum, t) => sum + signedAmount(t), 0);
}

export const currentSavings = calculateSavingsBalance;

/** Everything ever added to savings — automatic entries + manual deposits. */
export function totalSaved(transactions) {
  return (transactions || []).reduce((sum, t) => (isPositiveContribution(t) ? sum + t.amount : sum), 0);
}

/** Everything ever taken out of savings. */
export function totalWithdrawn(transactions) {
  return (transactions || []).reduce((sum, t) => (isWithdrawalContribution(t) ? sum + t.amount : sum), 0);
}

/** Net amount saved (deposits + automatic − withdrawals) restricted to a set of local dates. */
export function savedInRange(transactions, dates) {
  const set = new Set(dates || []);
  return (transactions || []).reduce((sum, t) => (set.has(t.date) ? sum + signedAmount(t) : sum), 0);
}

/** Amount already withdrawn against a specific day's shortfall via "Cover from Savings". */
export function coveredForDay(transactions, iso) {
  return (transactions || []).reduce(
    (sum, t) => (t.type === "shortfall_coverage" && t.sourceDay === iso ? sum + t.amount : sum),
    0
  );
}

/**
 * Recompute the single automatic-savings transaction for one day and
 * return the (possibly unchanged) transactions array.
 */
export function reconcileDailySavings(transactions, iso, day, makeId, now) {
  const amount = calculateAutomaticSavings(day);
  const index = (transactions || []).findIndex((t) => t.type === "automatic" && t.sourceDay === iso);

  if (amount <= 0) {
    if (index === -1) return transactions;
    return (transactions || []).filter((_, i) => i !== index);
  }

  if (index === -1) {
    const tx = {
      id: makeId(),
      type: "automatic",
      amount,
      date: iso,
      sourceDay: iso,
      description: AUTOMATIC_DESCRIPTION,
      createdAt: now(),
    };
    return [...(transactions || []), tx];
  }

  const existing = (transactions || [])[index];
  if (existing.amount === amount) return transactions;
  const next = (transactions || []).slice();
  next[index] = { ...existing, amount };
  return next;
}

export const reconcileAutomaticForDay = reconcileDailySavings;

/**
 * Reconcile automatic savings for every persisted day in one pass.
 */
export function reconcileAllDays(transactions, days, makeId, now) {
  let next = transactions || [];
  for (const iso of Object.keys(days || {})) {
    next = reconcileDailySavings(next, iso, days[iso], makeId, now);
  }
  return next;
}

/** Validate a manual withdrawal ("Use Savings") amount against the available balance. */
export function validateSavingsWithdrawal(amountInput, available) {
  const v = typeof amountInput === "number" ? amountInput : parseFloat(amountInput);
  if (amountInput === "" || amountInput === null || !Number.isFinite(v)) return "Enter a valid amount";
  if (v <= 0) return "Enter an amount greater than zero";
  if (v > available) return `You only have ${fmt(available)} available in savings.`;
  return null;
}

export const validateWithdrawalAmount = validateSavingsWithdrawal;

/** Validate a manual deposit amount (no upper bound). */
export function validateDepositAmount(amountInput) {
  const v = typeof amountInput === "number" ? amountInput : parseFloat(amountInput);
  if (amountInput === "" || amountInput === null || !Number.isFinite(v)) return "Enter a valid amount";
  if (v <= 0) return "Enter an amount greater than zero";
  return null;
}

export function calculateSavingsSummary(transactions, dates) {
  const set = new Set(dates || []);
  const summary = (transactions || []).reduce(
    (acc, tx) => {
      if (!set.has(tx.date)) return acc;
      if (tx.type === "automatic") acc.automaticSavings += tx.amount;
      if (tx.type === "deposit") acc.manualDeposits += tx.amount;
      if (tx.type === "withdrawal" || tx.type === "shortfall_coverage") acc.withdrawals += tx.amount;
      return acc;
    },
    { automaticSavings: 0, manualDeposits: 0, withdrawals: 0, netChange: 0 }
  );
  return { ...summary, netChange: summary.automaticSavings + summary.manualDeposits - summary.withdrawals };
}

export function calculateSavingsSummaryWithNet(transactions, dates) {
  return calculateSavingsSummary(transactions, dates);
}

export function calculateSavingsSummaryWithNetAndDates(transactions, dates) {
  return calculateSavingsSummary(transactions, dates);
}

export function calculateSavingsSummaryForRange(transactions, dates) {
  return calculateSavingsSummary(transactions, dates);
}

// Backward-compatible aliases for the earlier helper names.
export const automaticSavingsAmount = calculateAutomaticSavings;
export const calculateSavingsSummaryLegacy = calculateSavingsSummary;

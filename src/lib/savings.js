// Every screen that touches the Savings Wallet must agree on these
// numbers, so — same convention as calculations.js — they all route
// through this file rather than recomputing sums locally.

import { daySaved } from "./calculations.js";
import { fmt } from "./format.js";

export const AUTOMATIC_DESCRIPTION = "Automatic daily saving";
export const SHORTFALL_DESCRIPTION = "Covered daily shortfall";

/**
 * The portion of a day's remaining money that should become automatic
 * savings. Never negative — overspending is never auto-withdrawn.
 * @param {import("../types/index.js").DayRecord} day
 */
export function automaticSavingsAmount(day) {
  return Math.max(daySaved(day), 0);
}

function signedAmount(t) {
  return t.type === "withdrawal" ? -t.amount : t.amount;
}

/**
 * Current Savings Wallet balance, computed from the complete persisted
 * transaction history (never from just the visible page).
 * @param {import("../types/index.js").SavingsTransaction[]} transactions
 */
export function currentSavings(transactions) {
  return transactions.reduce((sum, t) => sum + signedAmount(t), 0);
}

/** Everything ever added to savings — automatic entries + manual deposits. */
export function totalSaved(transactions) {
  return transactions.reduce((sum, t) => (t.type !== "withdrawal" ? sum + t.amount : sum), 0);
}

/** Everything ever taken out of savings. */
export function totalWithdrawn(transactions) {
  return transactions.reduce((sum, t) => (t.type === "withdrawal" ? sum + t.amount : sum), 0);
}

/** Net amount saved (deposits + automatic − withdrawals) restricted to a set of local dates. */
export function savedInRange(transactions, dates) {
  const set = new Set(dates);
  return transactions.reduce((sum, t) => (set.has(t.date) ? sum + signedAmount(t) : sum), 0);
}

/** Amount already withdrawn against a specific day's shortfall via "Cover from Savings". */
export function coveredForDay(transactions, iso) {
  return transactions.reduce(
    (sum, t) => (t.type === "withdrawal" && t.sourceDay === iso ? sum + t.amount : sum),
    0
  );
}

/**
 * Recompute the single automatic-savings transaction for one day and
 * return the (possibly unchanged) transactions array.
 *
 * Idempotent by design: each day owns at most one "automatic" entry,
 * keyed by `sourceDay`. Calling this repeatedly for an unchanged day —
 * on every app open, refresh, page switch, or recalculation — never
 * creates a duplicate and never mutates the input array. If the day's
 * received/expenses changed since the last reconciliation, the existing
 * entry is updated in place instead of a new one being added. If the
 * day no longer has anything left over, any previous automatic entry
 * for it is removed rather than left stale.
 *
 * @param {import("../types/index.js").SavingsTransaction[]} transactions
 * @param {string} iso - local YYYY-MM-DD of the day
 * @param {import("../types/index.js").DayRecord} day
 * @param {() => string} makeId
 * @param {() => string} now - returns the current ISO timestamp
 */
export function reconcileAutomaticForDay(transactions, iso, day, makeId, now) {
  const amount = automaticSavingsAmount(day);
  const index = transactions.findIndex((t) => t.type === "automatic" && t.sourceDay === iso);

  if (amount <= 0) {
    if (index === -1) return transactions;
    return transactions.filter((_, i) => i !== index);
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
    return [...transactions, tx];
  }

  const existing = transactions[index];
  if (existing.amount === amount) return transactions;
  const next = transactions.slice();
  next[index] = { ...existing, amount };
  return next;
}

/**
 * Reconcile automatic savings for every persisted day in one pass —
 * used for the one-time/one-load migration of historical data, and safe
 * to call on every app start since it's built entirely out of the
 * idempotent per-day reconciliation above.
 */
export function reconcileAllDays(transactions, days, makeId, now) {
  let next = transactions;
  for (const iso of Object.keys(days)) {
    next = reconcileAutomaticForDay(next, iso, days[iso], makeId, now);
  }
  return next;
}

/** Validate a manual withdrawal ("Use Savings") amount against the available balance. */
export function validateWithdrawalAmount(amountInput, available) {
  const v = typeof amountInput === "number" ? amountInput : parseFloat(amountInput);
  if (amountInput === "" || amountInput === null || !Number.isFinite(v)) return "Enter a valid amount";
  if (v <= 0) return "Enter an amount greater than zero";
  if (v > available) return `You only have ${fmt(available)} available in savings.`;
  return null;
}

/** Validate a manual deposit amount (no upper bound). */
export function validateDepositAmount(amountInput) {
  const v = typeof amountInput === "number" ? amountInput : parseFloat(amountInput);
  if (amountInput === "" || amountInput === null || !Number.isFinite(v)) return "Enter a valid amount";
  if (v <= 0) return "Enter an amount greater than zero";
  return null;
}

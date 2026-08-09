/**
 * Shared data-model shapes for Pocket Tracker.
 * The project uses plain JS + JSDoc (not TypeScript) to match the
 * existing codebase, but the shapes below are the source of truth.
 *
 * @typedef {"transport"|"food"|"snacks"|"study"|"shopping"|"entertainment"|"personal"|"other"} ExpenseCategory
 *
 * @typedef {Object} Expense
 * @property {string} id
 * @property {number} amount
 * @property {string} note
 * @property {ExpenseCategory} category
 * @property {string} timestamp - full ISO timestamp, e.g. 2026-08-09T14:03:00.000Z
 *
 * @typedef {Object} DayRecord
 * @property {number} received
 * @property {Expense[]} expenses
 *
 * @typedef {"automatic"|"deposit"|"withdrawal"|"shortfall_coverage"|"reversal"} SavingsTransactionType
 *
 * @typedef {Object} SavingsTransaction
 * @property {string} id
 * @property {SavingsTransactionType} type
 * @property {number} amount - always stored positive; `type` determines whether it adds to or subtracts from the balance
 * @property {string} date - local YYYY-MM-DD this transaction is attributed to
 * @property {string} [description]
 * @property {string} [sourceDay] - local YYYY-MM-DD of the day record this was generated from (set for "automatic" entries and shortfall-cover withdrawals; used to keep them idempotent/reconcilable)
 * @property {string} [reversalOf]
 * @property {string} createdAt - full ISO timestamp
 *
 * @typedef {Object} SavingsGoal
 * @property {string} name
 * @property {number} target
 *
 * @typedef {Object} AppData
 * @property {Record<string, DayRecord>} days - keyed by local YYYY-MM-DD
 * @property {SavingsTransaction[]} savings - the complete, persisted savings transaction history
 * @property {SavingsGoal|null} savingsGoal
 * @property {1} version
 */

// `bg`/`fg` are purely cosmetic (icon-chip tint) — safe to ignore for any
// consumer that only needs `label`/`icon`.
export const CATEGORIES = [
  { id: "transport", label: "Transport", icon: "🚌", bg: "#e8f0ff", fg: "#2f6fed" },
  { id: "food", label: "Food", icon: "🍛", bg: "#fff1e6", fg: "#e8792f" },
  { id: "snacks", label: "Snacks & Drinks", icon: "☕", bg: "#fbf1de", fg: "#b9852e" },
  { id: "study", label: "Study", icon: "📚", bg: "#f1edff", fg: "#7c5cfc" },
  { id: "shopping", label: "Shopping", icon: "🛍️", bg: "#fdebf3", fg: "#e0559b" },
  { id: "entertainment", label: "Entertainment", icon: "🎮", bg: "#eef0ff", fg: "#5b6bf5" },
  { id: "personal", label: "Personal", icon: "👤", bg: "#e3f7f4", fg: "#12a594" },
  { id: "other", label: "Other", icon: "📦", bg: "#f1f1f2", fg: "#6b6f76" },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const DEFAULT_CATEGORY = "other";

export const DATA_VERSION = 1;

/** @returns {AppData} */
export function emptyAppData() {
  return { version: DATA_VERSION, days: {}, savings: [], savingsGoal: null };
}

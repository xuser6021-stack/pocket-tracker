/**
 * Shared data-model shapes for Pocket Tracker 2027.
 * Uses plain JS + JSDoc to match the existing codebase.
 *
 * @typedef {"transport"|"food"|"snacks"|"study"|"shopping"|"entertainment"|"personal"|"other"} ExpenseCategory
 * @typedef {"college"|"enjoyment"|"savings"|"happiness"} WalletId
 * @typedef {"worth_it"|"necessary"|"regret"|"unsure"} WorthItTag
 * @typedef {"bus"|"petrol"|"other"} TransportMode
 * @typedef {"monthly"|"college_day"|"unexpected"|"gift"} IncomeSource
 *
 * @typedef {Object} Expense
 * @property {string} id
 * @property {number} amount
 * @property {string} note
 * @property {ExpenseCategory} category
 * @property {WalletId} [walletId]
 * @property {WorthItTag|null} [worthIt]
 * @property {TransportMode|null} [transportMode]
 * @property {number|null} [distanceKm]
 * @property {string} timestamp - full ISO timestamp
 *
 * @typedef {Object} IncomeEntry
 * @property {string} id
 * @property {number} amount
 * @property {IncomeSource} source
 * @property {string} note
 * @property {Record<WalletId, number>} allocations
 * @property {string} timestamp
 *
 * @typedef {Object} DayRecord
 * @property {number} received
 * @property {Expense[]} expenses
 * @property {IncomeEntry[]} [incomes]
 *
 * @typedef {"automatic"|"deposit"|"withdrawal"|"shortfall_coverage"|"reversal"} SavingsTransactionType
 *
 * @typedef {Object} SavingsTransaction
 * @property {string} id
 * @property {SavingsTransactionType} type
 * @property {number} amount
 * @property {string} date
 * @property {string} [description]
 * @property {string} [sourceDay]
 * @property {string} [reversalOf]
 * @property {string} createdAt
 *
 * @typedef {Object} WalletTransfer
 * @property {string} id
 * @property {WalletId} fromWallet
 * @property {WalletId} toWallet
 * @property {number} amount
 * @property {string} date
 * @property {string} [note]
 * @property {string} createdAt
 *
 * @typedef {Object} GoalContribution
 * @property {string} id
 * @property {"deposit"|"withdrawal"} type
 * @property {number} amount
 * @property {string} date
 * @property {string} [sourceWallet]
 * @property {string} [note]
 * @property {string} createdAt
 *
 * @typedef {Object} HappinessGoal
 * @property {string} id
 * @property {string} name
 * @property {string} icon
 * @property {string} color
 * @property {number} targetAmount
 * @property {string} [targetDate]
 * @property {"low"|"medium"|"high"} priority
 * @property {string} [description]
 * @property {"active"|"paused"|"completed"|"archived"} status
 * @property {GoalContribution[]} contributions
 * @property {string} createdAt
 * @property {string} [completedAt]
 *
 * @typedef {Object} BudgetConfig
 * @property {number} daily
 * @property {number} weekly
 * @property {number} monthly
 * @property {Record<string, number>} categories
 * @property {{ gentle: number, warning: number, reached: number }} warningThresholds
 *
 * @typedef {Object} TransportSettings
 * @property {number} petrolPricePerLitre
 * @property {number} vehicleMileageKmPerLitre
 * @property {number} defaultBusFare
 * @property {number} monthlyBudget
 *
 * @typedef {Object} NoSpendChallenge
 * @property {boolean} active
 * @property {boolean} paused
 * @property {string|null} startDate
 * @property {number} durationDays
 * @property {string[]} excludedCategories
 * @property {string[]} completedDays
 * @property {number} estimatedDailySpend
 */

export const CATEGORIES = [
  { id: "transport", label: "Transport", icon: "🚌", bg: "#1b2e26", fg: "#4ade80", defaultWallet: "college" },
  { id: "food", label: "Food", icon: "🍛", bg: "#2e261b", fg: "#fb923c", defaultWallet: "college" },
  { id: "snacks", label: "Snacks & Drinks", icon: "☕", bg: "#2c2419", fg: "#fbbf24", defaultWallet: "college" },
  { id: "study", label: "Study", icon: "📚", bg: "#212036", fg: "#a78bfa", defaultWallet: "college" },
  { id: "shopping", label: "Shopping", icon: "🛍️", bg: "#301d28", fg: "#f472b6", defaultWallet: "enjoyment" },
  { id: "entertainment", label: "Entertainment", icon: "🎮", bg: "#1e2238", fg: "#818cf8", defaultWallet: "enjoyment" },
  { id: "personal", label: "Personal", icon: "👤", bg: "#172d2b", fg: "#2dd4bf", defaultWallet: "college" },
  { id: "other", label: "Other", icon: "📦", bg: "#222624", fg: "#9ca3af", defaultWallet: "college" },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const DEFAULT_CATEGORY = "other";

export const WALLETS = [
  {
    id: "college",
    name: "College Essentials",
    shortName: "Essentials",
    icon: "🎓",
    accent: "#22c55e",
    description: "Petrol, bus fares, snacks, study & daily college needs",
    isAvailable: true,
  },
  {
    id: "enjoyment",
    name: "Enjoyment Wallet",
    shortName: "Enjoyment",
    icon: "✨",
    accent: "#f59e0b",
    description: "Entertainment, shopping, eating out & spontaneous fun",
    isAvailable: true,
  },
  {
    id: "savings",
    name: "Savings Wallet",
    shortName: "Savings",
    icon: "🛡️",
    accent: "#10b981",
    description: "Protected savings, emergency fund & future security",
    isAvailable: false,
  },
  {
    id: "happiness",
    name: "Happiness Fund",
    shortName: "Happiness",
    icon: "🌟",
    accent: "#34d399",
    description: "Trips with friends, passions, hobbies & dream purchases",
    isAvailable: false,
  },
];

export const WALLET_MAP = Object.fromEntries(WALLETS.map((w) => [w.id, w]));

export const INCOME_SOURCES = [
  { id: "college_day", label: "College-Day Allowance", icon: "🎒", hint: "Usually ₹150–₹200" },
  { id: "monthly", label: "Monthly Pocket Money", icon: "🗓️", hint: "Usually ~₹1,000" },
  { id: "unexpected", label: "Unexpected Income", icon: "⚡", hint: "Freelance, refund, bonus" },
  { id: "gift", label: "Gift / Special Money", icon: "🎁", hint: "Family gift or festival" },
];

export const ALLOCATION_PRESETS = {
  college_day: { college: 0.5, enjoyment: 0.15, savings: 0.2, happiness: 0.15 },
  monthly: { college: 0.4, enjoyment: 0.2, savings: 0.25, happiness: 0.15 },
  unexpected: { college: 0.2, enjoyment: 0.25, savings: 0.3, happiness: 0.25 },
  gift: { college: 0.1, enjoyment: 0.25, savings: 0.3, happiness: 0.35 },
};

export const WORTH_IT_OPTIONS = [
  { id: "worth_it", label: "Worth it ❤️", short: "Worth it", tone: "good" },
  { id: "necessary", label: "Necessary", short: "Necessary", tone: "neutral" },
  { id: "regret", label: "Regret it", short: "Regret", tone: "warn" },
  { id: "unsure", label: "Not sure", short: "Unsure", tone: "muted" },
];

export const WORTH_IT_MAP = Object.fromEntries(WORTH_IT_OPTIONS.map((o) => [o.id, o]));

export const TRANSPORT_MODES = [
  { id: "bus", label: "Bus", icon: "🚌" },
  { id: "petrol", label: "Petrol", icon: "⛽" },
  { id: "other", label: "Other", icon: "🚲" },
];

export const HAPPINESS_GOAL_ICONS = ["✈️", "🎸", "🎧", "📷", "💻", "🏔️", "🎁", "🏍️", "👟", "🎮", "📚", "🌟"];
export const HAPPINESS_GOAL_COLORS = ["#22c55e", "#10b981", "#f59e0b", "#38bdf8", "#a78bfa", "#f472b6"];

export const DAY_MODES = [
  { id: "college", label: "College Day", icon: "🎒" },
  { id: "weekend", label: "Weekend", icon: "🛋️" },
  { id: "holiday", label: "Holiday", icon: "🌴" },
];

export const CHALLENGE_TYPES = [
  { id: "no_unnecessary", label: "No Unnecessary Spend", desc: "Skip non-essential purchases while keeping essentials." },
  { id: "daily_savings", label: "Daily Savings Streak", desc: "Save or stay under your daily spending limit." },
  { id: "weekly_savings", label: "Weekly Savings Challenge", desc: "Hit positive net savings each week." },
  { id: "monthly_savings", label: "Monthly Savings Challenge", desc: "Build consistent monthly savings." },
];

export const DATA_VERSION = 3;

export function defaultAllowancePlan() {
  return {
    dailyCollegeAllowance: 150,
    dailySpendingLimit: 80,
    monthlyAdditionalIncome: 1000,
    dayModes: {},
  };
}

export function defaultBudgets() {
  return {
    daily: 0,
    weekly: 0,
    monthly: 0,
    categories: {},
    warningThresholds: { gentle: 70, warning: 90, reached: 100 },
  };
}

export function defaultTransportSettings() {
  return {
    petrolPricePerLitre: 105,
    vehicleMileageKmPerLitre: 45,
    defaultBusFare: 70,
    typicalBikeCost: 120,
    monthlyBudget: 0,
  };
}

export function defaultNoSpendChallenge() {
  return {
    type: "no_unnecessary",
    active: false,
    paused: false,
    startDate: null,
    durationDays: 7,
    graceDaysAllowed: 2,
    excludedCategories: ["transport", "food", "study"],
    completedDays: [],
    estimatedDailySpend: 100,
  };
}

/** @returns {AppData} */
export function emptyAppData() {
  return {
    version: DATA_VERSION,
    days: {},
    savings: [],
    savingsGoal: null,
    walletTransfers: [],
    happinessGoals: [],
    budgets: defaultBudgets(),
    transportSettings: defaultTransportSettings(),
    noSpendChallenge: defaultNoSpendChallenge(),
    allowancePlan: defaultAllowancePlan(),
    checkins: {},
    yearlyTargets: { "2027": 12000 },
    onboardingDismissed: false,
  };
}

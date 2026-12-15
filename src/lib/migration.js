import {
  CATEGORY_MAP,
  DATA_VERSION,
  DEFAULT_CATEGORY,
  defaultAllowancePlan,
  defaultBudgets,
  defaultNoSpendChallenge,
  defaultTransportSettings,
  emptyAppData,
} from "../types/index.js";

/**
 * Resolve which wallet an expense belongs to.
 * Uses explicit `expense.walletId` when present, otherwise falls back
 * to the category's default wallet so legacy v1 expenses map cleanly.
 */
export function resolveExpenseWallet(expense) {
  if (expense && expense.walletId) return expense.walletId;
  const cat = CATEGORY_MAP[expense?.category] || CATEGORY_MAP[DEFAULT_CATEGORY];
  return cat?.defaultWallet || "college";
}

function normalizeSavingsGoal(rawGoal) {
  if (!rawGoal || typeof rawGoal !== "object") return null;
  const name = typeof rawGoal.name === "string" ? rawGoal.name.trim() : "";
  const target = Number(rawGoal.target);
  if (!name || !Number.isFinite(target) || target <= 0) return null;
  return { name, target };
}

function normalizeDays(rawDays) {
  if (!rawDays || typeof rawDays !== "object" || Array.isArray(rawDays)) return {};
  const next = {};
  for (const [iso, day] of Object.entries(rawDays)) {
    if (!day || typeof day !== "object") continue;
    const received = Number(day.received);
    const expenses = Array.isArray(day.expenses)
      ? day.expenses
          .filter((e) => e && typeof e === "object" && Number.isFinite(Number(e.amount)) && Number(e.amount) > 0)
          .map((e) => ({
            id: String(e.id || `${iso}-${Math.random().toString(36).slice(2, 7)}`),
            amount: Number(e.amount),
            note: typeof e.note === "string" ? e.note : "",
            category: CATEGORY_MAP[e.category] ? e.category : DEFAULT_CATEGORY,
            walletId: e.walletId || undefined,
            worthIt: e.worthIt || null,
            transportMode: e.transportMode || null,
            distanceKm: Number.isFinite(Number(e.distanceKm)) && Number(e.distanceKm) > 0 ? Number(e.distanceKm) : null,
            timestamp: typeof e.timestamp === "string" ? e.timestamp : `${iso}T12:00:00.000Z`,
          }))
      : [];
    const incomes = Array.isArray(day.incomes) ? day.incomes : undefined;
    next[iso] = {
      received: Number.isFinite(received) && received >= 0 ? received : 0,
      expenses,
      ...(incomes ? { incomes } : {}),
    };
  }
  return next;
}

function normalizeHappinessGoals(rawGoals, legacyGoal) {
  if (Array.isArray(rawGoals) && rawGoals.length > 0) {
    return rawGoals.map((g) => ({
      id: String(g.id),
      name: String(g.name || "Untitled Goal"),
      icon: g.icon || "🌟",
      color: g.color || "#22c55e",
      targetAmount: Math.max(1, Number(g.targetAmount) || 1),
      targetDate: g.targetDate || "",
      priority: g.priority || "medium",
      description: g.description || "",
      status: g.status || "active",
      contributions: Array.isArray(g.contributions) ? g.contributions : [],
      createdAt: g.createdAt || new Date().toISOString(),
      completedAt: g.completedAt || undefined,
    }));
  }
  if (legacyGoal) {
    return [
      {
        id: "migrated-goal",
        name: legacyGoal.name,
        icon: "🌟",
        color: "#22c55e",
        targetAmount: legacyGoal.target,
        targetDate: "",
        priority: "high",
        description: "Migrated from your previous savings goal",
        status: "active",
        contributions: [],
        createdAt: new Date().toISOString(),
      },
    ];
  }
  return [];
}

function mergeBudgets(raw) {
  const base = defaultBudgets();
  if (!raw || typeof raw !== "object") return base;
  return {
    daily: Math.max(0, Number(raw.daily) || 0),
    weekly: Math.max(0, Number(raw.weekly) || 0),
    monthly: Math.max(0, Number(raw.monthly) || 0),
    categories: raw.categories && typeof raw.categories === "object" ? { ...raw.categories } : {},
    warningThresholds: {
      gentle: Number(raw.warningThresholds?.gentle) || 70,
      warning: Number(raw.warningThresholds?.warning) || 90,
      reached: Number(raw.warningThresholds?.reached) || 100,
    },
  };
}

function mergeTransportSettings(raw) {
  const base = defaultTransportSettings();
  if (!raw || typeof raw !== "object") return base;
  return {
    petrolPricePerLitre: Number(raw.petrolPricePerLitre) > 0 ? Number(raw.petrolPricePerLitre) : base.petrolPricePerLitre,
    vehicleMileageKmPerLitre: Number(raw.vehicleMileageKmPerLitre) > 0 ? Number(raw.vehicleMileageKmPerLitre) : base.vehicleMileageKmPerLitre,
    defaultBusFare: Number(raw.defaultBusFare) >= 0 ? Number(raw.defaultBusFare) : base.defaultBusFare,
    typicalBikeCost: Number(raw.typicalBikeCost) > 0 ? Number(raw.typicalBikeCost) : base.typicalBikeCost,
    monthlyBudget: Number(raw.monthlyBudget) >= 0 ? Number(raw.monthlyBudget) : 0,
  };
}

function mergeNoSpendChallenge(raw) {
  const base = defaultNoSpendChallenge();
  if (!raw || typeof raw !== "object") return base;
  return {
    type: typeof raw.type === "string" ? raw.type : base.type,
    active: Boolean(raw.active),
    paused: Boolean(raw.paused),
    startDate: typeof raw.startDate === "string" ? raw.startDate : null,
    durationDays: Math.max(1, Number(raw.durationDays) || 7),
    graceDaysAllowed: Number.isFinite(Number(raw.graceDaysAllowed)) ? Math.max(0, Number(raw.graceDaysAllowed)) : base.graceDaysAllowed,
    excludedCategories: Array.isArray(raw.excludedCategories) ? raw.excludedCategories : base.excludedCategories,
    completedDays: Array.isArray(raw.completedDays) ? raw.completedDays : [],
    estimatedDailySpend: Number(raw.estimatedDailySpend) >= 0 ? Number(raw.estimatedDailySpend) : base.estimatedDailySpend,
  };
}

function mergeAllowancePlan(raw) {
  const base = defaultAllowancePlan();
  if (!raw || typeof raw !== "object") return base;
  const numOr = (val, fallback) => {
    const n = Number(val);
    return val !== undefined && val !== null && Number.isFinite(n) ? Math.max(0, n) : fallback;
  };
  return {
    dailyCollegeAllowance: numOr(raw.dailyCollegeAllowance, base.dailyCollegeAllowance),
    dailySpendingLimit: numOr(raw.dailySpendingLimit, base.dailySpendingLimit),
    monthlyAdditionalIncome: numOr(raw.monthlyAdditionalIncome, base.monthlyAdditionalIncome),
    dayModes: raw.dayModes && typeof raw.dayModes === "object" && !Array.isArray(raw.dayModes) ? { ...raw.dayModes } : {},
  };
}

/**
 * Backward-compatible migration from v1/v2 (or pre-versioned) backups & localStorage
 * to v3. Never discards existing days, savings, or goals.
 */
export function migrateAppData(parsed) {
  if (!parsed || typeof parsed !== "object") return emptyAppData();
  const legacyGoal = normalizeSavingsGoal(parsed.savingsGoal);
  const days = normalizeDays(parsed.days);
  const savings = Array.isArray(parsed.savings) ? parsed.savings : [];
  const walletTransfers = Array.isArray(parsed.walletTransfers) ? parsed.walletTransfers : [];
  const happinessGoals = normalizeHappinessGoals(parsed.happinessGoals, legacyGoal);
  const budgets = mergeBudgets(parsed.budgets);
  const transportSettings = mergeTransportSettings(parsed.transportSettings);
  const noSpendChallenge = mergeNoSpendChallenge(parsed.noSpendChallenge);
  const allowancePlan = mergeAllowancePlan(parsed.allowancePlan);
  const checkins = parsed.checkins && typeof parsed.checkins === "object" && !Array.isArray(parsed.checkins) ? parsed.checkins : {};
  const yearlyTargets =
    parsed.yearlyTargets && typeof parsed.yearlyTargets === "object"
      ? { "2027": 12000, ...parsed.yearlyTargets }
      : { "2027": 12000 };

  return {
    version: DATA_VERSION,
    days,
    savings,
    savingsGoal: legacyGoal,
    walletTransfers,
    happinessGoals,
    budgets,
    transportSettings,
    noSpendChallenge,
    allowancePlan,
    checkins,
    yearlyTargets,
    onboardingDismissed: Boolean(parsed.onboardingDismissed),
  };
}

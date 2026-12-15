import { emptyAppData, DATA_VERSION } from "../types/index.js";
import { migrateAppData } from "./migration.js";

const STORAGE_KEY = "pocket-tracker:data";
const THEME_KEY = "pocket-tracker:theme";

function isValidAppData(data) {
  if (!data || typeof data !== "object") return false;
  if (typeof data.days !== "object" || data.days === null || Array.isArray(data.days)) return false;
  if (data.savings !== undefined && !Array.isArray(data.savings)) return false;
  if (data.savingsGoal !== undefined && data.savingsGoal !== null && typeof data.savingsGoal !== "object") return false;
  return true;
}

/**
 * Load all app data, migrating v1 records to v2 non-destructively.
 */
export function loadData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyAppData();
    const parsed = JSON.parse(raw);
    if (!isValidAppData(parsed)) return emptyAppData();
    return migrateAppData(parsed);
  } catch {
    return emptyAppData();
  }
}

/**
 * Persist all app data. Returns true on success, false on failure.
 */
export function saveData(data) {
  try {
    const payload = {
      version: DATA_VERSION,
      days: data.days || {},
      savings: data.savings || [],
      savingsGoal: data.savingsGoal || null,
      walletTransfers: data.walletTransfers || [],
      happinessGoals: data.happinessGoals || [],
      budgets: data.budgets,
      transportSettings: data.transportSettings,
      noSpendChallenge: data.noSpendChallenge,
      allowancePlan: data.allowancePlan,
      checkins: data.checkins || {},
      yearlyTargets: data.yearlyTargets || { "2027": 12000 },
      onboardingDismissed: Boolean(data.onboardingDismissed),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadThemePreference() {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "dark";
  } catch {
    return "dark";
  }
}

export function saveThemePreference(pref) {
  try {
    window.localStorage.setItem(THEME_KEY, pref);
    return true;
  } catch {
    return false;
  }
}

/** Serialize current data as a downloadable JSON backup string. */
export function serializeBackup(data) {
  return JSON.stringify(
    {
      version: DATA_VERSION,
      exportedAt: new Date().toISOString(),
      days: data.days || {},
      savings: data.savings || [],
      savingsGoal: data.savingsGoal || null,
      walletTransfers: data.walletTransfers || [],
      happinessGoals: data.happinessGoals || [],
      budgets: data.budgets,
      transportSettings: data.transportSettings,
      noSpendChallenge: data.noSpendChallenge,
      allowancePlan: data.allowancePlan,
      checkins: data.checkins || {},
      yearlyTargets: data.yearlyTargets || { "2027": 12000 },
      onboardingDismissed: Boolean(data.onboardingDismissed),
    },
    null,
    2
  );
}

/**
 * Parse an uploaded backup file's text (supports both v1 and v2 backups).
 */
export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON. Choose a Pocket Tracker backup file.");
  }
  if (!isValidAppData(parsed)) {
    throw new Error("This file doesn't look like a Pocket Tracker backup.");
  }
  return migrateAppData(parsed);
}

export function clearAllData() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

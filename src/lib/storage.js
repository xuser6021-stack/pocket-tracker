import { emptyAppData, DATA_VERSION } from "../types/index.js";

// Everything the app persists lives under this one localStorage key.
// A single key (rather than scattered ones) keeps refresh/restart/reopen
// behaviour predictable and makes backup/restore trivial.
const STORAGE_KEY = "pocket-tracker:data";
const THEME_KEY = "pocket-tracker:theme";

function isValidAppData(data) {
  if (!data || typeof data !== "object") return false;
  if (typeof data.days !== "object" || data.days === null || Array.isArray(data.days)) return false;
  if (data.savings !== undefined && !Array.isArray(data.savings)) return false;
  if (data.savingsGoal !== undefined && data.savingsGoal !== null && typeof data.savingsGoal !== "object") return false;
  return true;
}

// Backups/localStorage written before the Savings Wallet feature existed
// have no `savings` field at all — treat that the same as an empty
// history rather than rejecting the file or losing the rest of the data.
function normalizeSavings(parsed) {
  return Array.isArray(parsed.savings) ? parsed.savings : [];
}

function normalizeSavingsGoal(parsed) {
  if (!parsed || !parsed.savingsGoal || typeof parsed.savingsGoal !== "object") return null;
  const name = typeof parsed.savingsGoal.name === "string" ? parsed.savingsGoal.name.trim() : "";
  const target = Number(parsed.savingsGoal.target);
  if (!name || !Number.isFinite(target) || target <= 0) return null;
  return { name, target };
}

/**
 * Load all app data. Never throws — falls back to an empty, valid
 * state if localStorage is unavailable, empty, or corrupted, so a
 * bad read can never wipe out (or crash on top of) real data.
 */
export function loadData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyAppData();
    const parsed = JSON.parse(raw);
    if (!isValidAppData(parsed)) return emptyAppData();
    return { version: DATA_VERSION, days: parsed.days, savings: normalizeSavings(parsed), savingsGoal: normalizeSavingsGoal(parsed) };
  } catch {
    // Corrupted JSON, storage disabled, or private-mode quota issues.
    return emptyAppData();
  }
}

/**
 * Persist all app data. Returns true on success, false on failure
 * (e.g. quota exceeded / storage disabled) so callers can show a
 * friendly message instead of silently losing an entry.
 */
export function saveData(data) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: DATA_VERSION, days: data.days, savings: data.savings || [], savingsGoal: data.savingsGoal || null })
    );
    return true;
  } catch {
    return false;
  }
}

export function loadThemePreference() {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "system";
  } catch {
    return "system";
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
    { version: DATA_VERSION, exportedAt: new Date().toISOString(), days: data.days, savings: data.savings || [], savingsGoal: data.savingsGoal || null },
    null,
    2
  );
}

/**
 * Parse an uploaded backup file's text. Throws a descriptive Error
 * (never a raw JSON.parse SyntaxError) if the file isn't a valid backup,
 * so the UI can show a friendly message.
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
  return { version: DATA_VERSION, days: parsed.days, savings: normalizeSavings(parsed), savingsGoal: normalizeSavingsGoal(parsed) };
}

export function clearAllData() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { loadData, saveData, clearAllData as clearStorage } from "./storage.js";
import { todayISO } from "./dates.js";
import { DEFAULT_CATEGORY } from "../types/index.js";
import { calculateSavingsBalance, reconcileAllDays, reconcileDailySavings, SHORTFALL_DESCRIPTION } from "./savings.js";

function makeId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

const nowISO = () => new Date().toISOString();

/**
 * Owns the app's single piece of persisted state (all `days` plus the
 * `savings` transaction history) and every mutation. Kept in one hook so
 * every page reads/writes through the same path — no divergent local
 * copies, no double-counted expenses, no double-counted savings.
 */
export function useAppData() {
  const [data, setData] = useState(() => loadData());
  const [saveError, setSaveError] = useState(false);

  const commit = useCallback((next) => {
    setData(next);
    const ok = saveData(next);
    setSaveError(!ok);
  }, []);

  // One-time (per load) migration/backfill: reconcile automatic savings
  // for every persisted day. Safe to run on every mount — the underlying
  // reconciliation is idempotent, so this never creates duplicates for
  // days that already have a correct automatic entry.
  useEffect(() => {
    setData((prev) => {
      const savings = reconcileAllDays(prev.savings, prev.days, makeId, nowISO);
      if (savings === prev.savings) return prev;
      const next = { ...prev, savings };
      saveData(next);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Make sure `iso` has a record so today "just exists" the moment the
   * calendar date changes — without touching any day that already has
   * data. Never overwrites an existing record (e.g. one already started
   * with a received amount, or with expenses on it).
   */
  const ensureDay = useCallback((iso) => {
    setData((prev) => {
      if (prev.days[iso]) return prev;
      const next = { ...prev, days: { ...prev.days, [iso]: { received: 0, expenses: [] } } };
      saveData(next);
      return next;
    });
  }, []);

  // Initialize today's (empty) record on load, and again whenever the
  // local calendar date rolls over while the app stays open — covers
  // both "opened fresh this morning" and "left open across midnight".
  useEffect(() => {
    const tick = () => ensureDay(todayISO());
    tick();
    const id = setInterval(tick, 60 * 1000);
    const onVisible = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", tick);
    };
  }, [ensureDay]);

  // Every mutation below that can change a day's `received − expenses`
  // also reconciles that day's automatic savings entry in the same
  // commit — one state update, never a duplicate, never a stale amount.
  const commitDay = useCallback((iso, day) => {
    setData((prev) => {
      const savings = reconcileDailySavings(prev.savings, iso, day, makeId, nowISO);
      const next = { ...prev, days: { ...prev.days, [iso]: day }, savings };
      saveData(next);
      return next;
    });
  }, []);

  const startDay = useCallback((iso, received) => {
    commitDay(iso, { received, expenses: [] });
  }, [commitDay]);

  const setReceived = useCallback((iso, received) => {
    setData((prev) => {
      const day = prev.days[iso] || { received: 0, expenses: [] };
      const nextDay = { ...day, received };
      const savings = reconcileDailySavings(prev.savings, iso, nextDay, makeId, nowISO);
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
      saveData(next);
      return next;
    });
  }, []);

  const addExpense = useCallback((iso, { amount, note, category, timestamp }) => {
    setData((prev) => {
      const day = prev.days[iso] || { received: 0, expenses: [] };
      const expense = {
        id: makeId(),
        amount,
        note: (note || "").trim(),
        category: category || DEFAULT_CATEGORY,
        timestamp: timestamp || new Date().toISOString(),
      };
      const nextDay = { ...day, expenses: [expense, ...day.expenses] };
      const savings = reconcileDailySavings(prev.savings, iso, nextDay, makeId, nowISO);
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
      saveData(next);
      return next;
    });
  }, []);

  const updateExpense = useCallback((iso, id, patch) => {
    setData((prev) => {
      const day = prev.days[iso];
      if (!day) return prev;
      const expenses = day.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e));
      const nextDay = { ...day, expenses };
      const savings = reconcileDailySavings(prev.savings, iso, nextDay, makeId, nowISO);
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
      saveData(next);
      return next;
    });
  }, []);

  const deleteExpense = useCallback((iso, id) => {
    setData((prev) => {
      const day = prev.days[iso];
      if (!day) return prev;
      const nextDay = { ...day, expenses: day.expenses.filter((e) => e.id !== id) };
      const savings = reconcileDailySavings(prev.savings, iso, nextDay, makeId, nowISO);
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
      saveData(next);
      return next;
    });
  }, []);

  /** Manual "Add to Savings" deposit — never counted as income. */
  const depositSavings = useCallback((amount, description) => {
    setData((prev) => {
      const tx = {
        id: makeId(),
        type: "deposit",
        amount,
        date: todayISO(),
        description: (description || "").trim(),
        createdAt: nowISO(),
      };
      const next = { ...prev, savings: [...prev.savings, tx] };
      saveData(next);
      return next;
    });
    return true;
  }, []);

  /**
   * Manual "Use Savings" withdrawal. Returns false without committing
   * anything if the amount is invalid or exceeds the available balance —
   * the UI is expected to validate first, this is the last line of
   * defense against an overdraft.
   */
  const withdrawSavings = useCallback((amount, description) => {
    let applied = false;
    setData((prev) => {
      const available = calculateSavingsBalance(prev.savings);
      if (!(amount > 0) || amount > available) return prev;
      const tx = {
        id: makeId(),
        type: "withdrawal",
        amount,
        date: todayISO(),
        description: (description || "").trim(),
        createdAt: nowISO(),
      };
      const next = { ...prev, savings: [...prev.savings, tx] };
      saveData(next);
      applied = true;
      return next;
    });
    return applied;
  }, []);

  /**
   * "Cover from Savings" for a specific over-budget day. Records a
   * dedicated shortfall-coverage transaction without ever touching the
   * day's actual expenses — the expense total stays exactly what the user spent.
   */
  const coverShortfall = useCallback((iso, amount) => {
    let applied = false;
    setData((prev) => {
      const available = calculateSavingsBalance(prev.savings);
      if (!(amount > 0) || amount > available) return prev;
      const tx = {
        id: makeId(),
        type: "shortfall_coverage",
        amount,
        date: iso,
        sourceDay: iso,
        description: SHORTFALL_DESCRIPTION,
        createdAt: nowISO(),
      };
      const next = { ...prev, savings: [...prev.savings, tx] };
      saveData(next);
      applied = true;
      return next;
    });
    return applied;
  }, []);

  const undoSavingsWithdrawal = useCallback((txId) => {
    let applied = false;
    setData((prev) => {
      const target = prev.savings.findLast((tx) => tx.id === txId);
      if (!target || target.type !== "withdrawal") return prev;
      const reversal = {
        id: makeId(),
        type: "reversal",
        amount: target.amount,
        date: todayISO(),
        description: `Reversed ${target.description || "withdrawal"}`,
        reversalOf: target.id,
        createdAt: nowISO(),
      };
      const next = { ...prev, savings: [...prev.savings, reversal] };
      saveData(next);
      applied = true;
      return next;
    });
    return applied;
  }, []);

  const setSavingsGoal = useCallback((goal) => {
    setData((prev) => {
      const next = { ...prev, savingsGoal: goal || null };
      saveData(next);
      return next;
    });
  }, []);

  const restoreBackup = useCallback((parsed) => {
    commit(parsed);
  }, [commit]);

  const clearAll = useCallback(() => {
    clearStorage();
    const fresh = { version: 1, days: {}, savings: [], savingsGoal: null };
    setData(fresh);
    setSaveError(false);
  }, []);

  const today = todayISO();
  const todayDay = useMemo(() => data.days[today] || null, [data, today]);

  return {
    data,
    days: data.days,
    savings: data.savings,
    savingsGoal: data.savingsGoal || null,
    today,
    todayDay,
    saveError,
    startDay,
    setReceived,
    addExpense,
    updateExpense,
    deleteExpense,
    depositSavings,
    withdrawSavings,
    coverShortfall,
    undoSavingsWithdrawal,
    setSavingsGoal,
    restoreBackup,
    clearAll,
  };
}

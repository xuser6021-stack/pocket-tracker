import { useCallback, useEffect, useMemo, useState } from "react";
import { loadData, saveData, clearAllData as clearStorage } from "./storage.js";
import { todayISO } from "./dates.js";
import { DEFAULT_CATEGORY } from "../types/index.js";
import { currentSavings, reconcileAllDays, reconcileAutomaticForDay, SHORTFALL_DESCRIPTION } from "./savings.js";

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
  // days that already have a correct automatic entry — but it does mean
  // pre-existing historical days with money left over get their
  // automatic savings entry created the first time this feature runs.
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
  const commitDay = useCallback(
    (iso, day) => {
      const savings = reconcileAutomaticForDay(data.savings, iso, day, makeId, nowISO);
      commit({ ...data, days: { ...data.days, [iso]: day }, savings });
    },
    [data, commit]
  );

  const startDay = useCallback(
    (iso, received) => {
      commitDay(iso, { received, expenses: [] });
    },
    [commitDay]
  );

  const setReceived = useCallback(
    (iso, received) => {
      const day = data.days[iso] || { received: 0, expenses: [] };
      commitDay(iso, { ...day, received });
    },
    [data, commitDay]
  );

  const addExpense = useCallback(
    (iso, { amount, note, category, timestamp }) => {
      const day = data.days[iso] || { received: 0, expenses: [] };
      const expense = {
        id: makeId(),
        amount,
        note: (note || "").trim(),
        category: category || DEFAULT_CATEGORY,
        timestamp: timestamp || new Date().toISOString(),
      };
      commitDay(iso, { ...day, expenses: [expense, ...day.expenses] });
    },
    [data, commitDay]
  );

  const updateExpense = useCallback(
    (iso, id, patch) => {
      const day = data.days[iso];
      if (!day) return;
      const expenses = day.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e));
      commitDay(iso, { ...day, expenses });
    },
    [data, commitDay]
  );

  const deleteExpense = useCallback(
    (iso, id) => {
      const day = data.days[iso];
      if (!day) return;
      commitDay(iso, { ...day, expenses: day.expenses.filter((e) => e.id !== id) });
    },
    [data, commitDay]
  );

  /** Manual "Add to Savings" deposit — never counted as income. */
  const depositSavings = useCallback(
    (amount, description) => {
      const tx = {
        id: makeId(),
        type: "deposit",
        amount,
        date: todayISO(),
        description: (description || "").trim(),
        createdAt: nowISO(),
      };
      commit({ ...data, savings: [...data.savings, tx] });
      return true;
    },
    [data, commit]
  );

  /**
   * Manual "Use Savings" withdrawal. Returns false without committing
   * anything if the amount is invalid or exceeds the available balance —
   * the UI is expected to validate first, this is the last line of
   * defense against an overdraft.
   */
  const withdrawSavings = useCallback(
    (amount, description) => {
      const available = currentSavings(data.savings);
      if (!(amount > 0) || amount > available) return false;
      const tx = {
        id: makeId(),
        type: "withdrawal",
        amount,
        date: todayISO(),
        description: (description || "").trim(),
        createdAt: nowISO(),
      };
      commit({ ...data, savings: [...data.savings, tx] });
      return true;
    },
    [data, commit]
  );

  /**
   * "Cover from Savings" for a specific over-budget day. Records a
   * withdrawal tagged with `sourceDay` (for the History view and for
   * `coveredForDay`) without ever touching the day's actual expenses —
   * the expense total stays exactly what the user spent.
   */
  const coverShortfall = useCallback(
    (iso, amount) => {
      const available = currentSavings(data.savings);
      if (!(amount > 0) || amount > available) return false;
      const tx = {
        id: makeId(),
        type: "withdrawal",
        amount,
        date: iso,
        sourceDay: iso,
        description: SHORTFALL_DESCRIPTION,
        createdAt: nowISO(),
      };
      commit({ ...data, savings: [...data.savings, tx] });
      return true;
    },
    [data, commit]
  );

  const restoreBackup = useCallback(
    (parsed) => {
      commit(parsed);
    },
    [commit]
  );

  const clearAll = useCallback(() => {
    clearStorage();
    const fresh = { version: 1, days: {}, savings: [] };
    setData(fresh);
    setSaveError(false);
  }, []);

  const today = todayISO();
  const todayDay = useMemo(() => data.days[today] || null, [data, today]);

  return {
    data,
    days: data.days,
    savings: data.savings,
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
    restoreBackup,
    clearAll,
  };
}

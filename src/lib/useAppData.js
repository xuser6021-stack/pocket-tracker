import { useCallback, useEffect, useMemo, useState } from "react";
import { loadData, saveData, clearAllData as clearStorage } from "./storage.js";
import { todayISO } from "./dates.js";
import { DEFAULT_CATEGORY, emptyAppData } from "../types/index.js";
import {
  calculateSavingsBalance,
  reconcileAllDays,
  reconcileDailySavings,
  SHORTFALL_DESCRIPTION,
} from "./savings.js";
import { calculateWalletStates, validateWalletTransfer } from "./wallets.js";
import { goalProgress } from "./happiness.js";

function makeId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

const nowISO = () => new Date().toISOString();

export function useAppData() {
  const [data, setData] = useState(() => loadData());
  const [saveError, setSaveError] = useState(false);

  const commit = useCallback((next) => {
    setData(next);
    const ok = saveData(next);
    setSaveError(!ok);
  }, []);

  // Reconcile legacy v1 days (days without explicit `incomes` array) on mount.
  useEffect(() => {
    setData((prev) => {
      const legacyDays = {};
      for (const [iso, day] of Object.entries(prev.days || {})) {
        if (!Array.isArray(day.incomes) || day.incomes.length === 0) {
          legacyDays[iso] = day;
        }
      }
      const savings = reconcileAllDays(prev.savings, legacyDays, makeId, nowISO);
      if (savings === prev.savings) return prev;
      const next = { ...prev, savings };
      saveData(next);
      return next;
    });
  }, []);

  const ensureDay = useCallback((iso) => {
    setData((prev) => {
      if (prev.days[iso]) return prev;
      const next = { ...prev, days: { ...prev.days, [iso]: { received: 0, expenses: [] } } };
      saveData(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const tick = () => ensureDay(todayISO());
    tick();
    const id = setInterval(tick, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", tick);
    };
  }, [ensureDay]);

  const startDay = useCallback((iso, received) => {
    setData((prev) => {
      const inc = {
        id: makeId(),
        amount: received,
        source: "college_day",
        note: "Daily pocket money",
        allocations: { college: received, enjoyment: 0, savings: 0, happiness: 0 },
        timestamp: nowISO(),
      };
      const nextDay = { received, expenses: [], incomes: [inc] };
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay } };
      saveData(next);
      return next;
    });
  }, []);

  const setReceived = useCallback((iso, received) => {
    setData((prev) => {
      const day = prev.days[iso] || { received: 0, expenses: [] };
      const nextDay = {
        ...day,
        received,
        incomes: [
          {
            id: makeId(),
            amount: received,
            source: "college_day",
            note: "Updated received amount",
            allocations: { college: received, enjoyment: 0, savings: 0, happiness: 0 },
            timestamp: nowISO(),
          },
        ],
      };
      // Remove any legacy automatic savings for this day since it now uses explicit allocations
      const savings = prev.savings.filter((t) => !(t.type === "automatic" && t.sourceDay === iso));
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
      saveData(next);
      return next;
    });
  }, []);

  /**
   * Add an income entry with optional 4-pocket allocations.
   * Synchronizes `day.received` without double-counting.
   */
  const addIncome = useCallback((iso, { amount, source = "college_day", note = "", allocations }) => {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return false;
    setData((prev) => {
      const day = prev.days[iso] || { received: 0, expenses: [] };
      const existingIncomes = Array.isArray(day.incomes) ? [...day.incomes] : [];

      // If this day had legacy `received` without `incomes`, preserve it cleanly first
      let savings = prev.savings;
      if (existingIncomes.length === 0 && day.received > 0) {
        const swept = savings
          .filter((t) => t.type === "automatic" && t.sourceDay === iso)
          .reduce((s, t) => s + t.amount, 0);
        const collegeAmt = Math.max(0, day.received - swept);
        if (collegeAmt > 0) {
          existingIncomes.push({
            id: makeId(),
            amount: collegeAmt,
            source: "college_day",
            note: "Previous received",
            allocations: { college: collegeAmt, enjoyment: 0, savings: 0, happiness: 0 },
            timestamp: nowISO(),
          });
        }
      }

      const safeAlloc = allocations || { college: amt, enjoyment: 0, savings: 0, happiness: 0 };
      const newIncome = {
        id: makeId(),
        amount: amt,
        source,
        note: (note || "").trim(),
        allocations: {
          college: Number(safeAlloc.college) || 0,
          enjoyment: Number(safeAlloc.enjoyment) || 0,
          savings: Number(safeAlloc.savings) || 0,
          happiness: Number(safeAlloc.happiness) || 0,
        },
        timestamp: nowISO(),
      };

      const nextIncomes = [...existingIncomes, newIncome];
      const nextReceived = day.received + amt;
      const nextDay = { ...day, received: nextReceived, incomes: nextIncomes };
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
      saveData(next);
      return next;
    });
    return true;
  }, []);

  const addExpense = useCallback(
    (iso, { amount, note, category, walletId, worthIt, transportMode, distanceKm, timestamp }) => {
      setData((prev) => {
        const day = prev.days[iso] || { received: 0, expenses: [] };
        const expense = {
          id: makeId(),
          amount: Number(amount),
          note: (note || "").trim(),
          category: category || DEFAULT_CATEGORY,
          walletId: walletId || undefined,
          worthIt: worthIt || null,
          transportMode: transportMode || null,
          distanceKm: Number.isFinite(Number(distanceKm)) && Number(distanceKm) > 0 ? Number(distanceKm) : null,
          timestamp: timestamp || nowISO(),
        };
        const nextDay = { ...day, expenses: [expense, ...day.expenses] };
        const isLegacyDay = !Array.isArray(day.incomes) || day.incomes.length === 0;
        const savings = isLegacyDay
          ? reconcileDailySavings(prev.savings, iso, nextDay, makeId, nowISO)
          : prev.savings;
        const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
        saveData(next);
        return next;
      });
    },
    []
  );

  const updateExpense = useCallback((iso, id, patch) => {
    setData((prev) => {
      const day = prev.days[iso];
      if (!day) return prev;
      const expenses = day.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e));
      const nextDay = { ...day, expenses };
      const isLegacyDay = !Array.isArray(day.incomes) || day.incomes.length === 0;
      const savings = isLegacyDay
        ? reconcileDailySavings(prev.savings, iso, nextDay, makeId, nowISO)
        : prev.savings;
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
      const isLegacyDay = !Array.isArray(day.incomes) || day.incomes.length === 0;
      const savings = isLegacyDay
        ? reconcileDailySavings(prev.savings, iso, nextDay, makeId, nowISO)
        : prev.savings;
      const next = { ...prev, days: { ...prev.days, [iso]: nextDay }, savings };
      saveData(next);
      return next;
    });
  }, []);

  const depositSavings = useCallback((amount, description) => {
    setData((prev) => {
      const tx = {
        id: makeId(),
        type: "deposit",
        amount: Number(amount),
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

  const withdrawSavings = useCallback((amount, description) => {
    let applied = false;
    setData((prev) => {
      const walletBalance = calculateWalletStates(prev).confirmedSavings;
      if (!(amount > 0) || amount > walletBalance) return prev;
      const tx = {
        id: makeId(),
        type: "withdrawal",
        amount: Number(amount),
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

  const coverShortfall = useCallback((iso, amount) => {
    let applied = false;
    setData((prev) => {
      const available = calculateWalletStates(prev).confirmedSavings || calculateSavingsBalance(prev.savings);
      if (!(amount > 0) || amount > available) return prev;
      const tx = {
        id: makeId(),
        type: "shortfall_coverage",
        amount: Number(amount),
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

  /** Internal wallet transfer — never counted as income or expense. */
  const transferBetweenWallets = useCallback(({ fromWallet, toWallet, amount, note = "", date }) => {
    let error = null;
    setData((prev) => {
      const ws = calculateWalletStates(prev);
      const err = validateWalletTransfer(fromWallet, toWallet, amount, ws);
      if (err) {
        error = err;
        return prev;
      }
      const tr = {
        id: makeId(),
        fromWallet,
        toWallet,
        amount: Number(amount),
        date: date || todayISO(),
        note: (note || "").trim(),
        createdAt: nowISO(),
      };
      const next = { ...prev, walletTransfers: [...(prev.walletTransfers || []), tr] };
      saveData(next);
      return next;
    });
    return { ok: !error, error };
  }, []);

  // --- Happiness Fund Goals ---
  const createHappinessGoal = useCallback((goalInput) => {
    const goal = {
      id: makeId(),
      name: (goalInput.name || "").trim(),
      icon: goalInput.icon || "🌟",
      color: goalInput.color || "#22c55e",
      targetAmount: Math.max(1, Number(goalInput.targetAmount) || 1),
      targetDate: goalInput.targetDate || "",
      priority: goalInput.priority || "medium",
      description: (goalInput.description || "").trim(),
      status: "active",
      contributions: [],
      createdAt: nowISO(),
    };
    setData((prev) => {
      const next = { ...prev, happinessGoals: [goal, ...(prev.happinessGoals || [])] };
      saveData(next);
      return next;
    });
    return goal;
  }, []);

  const updateHappinessGoal = useCallback((goalId, patch) => {
    setData((prev) => {
      const happinessGoals = (prev.happinessGoals || []).map((g) =>
        g.id === goalId ? { ...g, ...patch } : g
      );
      const next = { ...prev, happinessGoals };
      saveData(next);
      return next;
    });
  }, []);

  const deleteHappinessGoal = useCallback((goalId) => {
    setData((prev) => {
      const happinessGoals = (prev.happinessGoals || []).filter((g) => g.id !== goalId);
      const next = { ...prev, happinessGoals };
      saveData(next);
      return next;
    });
  }, []);

  const contributeToGoal = useCallback((goalId, { amount, sourceWallet = "happiness", note = "", date }) => {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, error: "Enter a valid amount", justCompleted: false };
    let error = null;
    let justCompleted = false;

    setData((prev) => {
      const ws = calculateWalletStates(prev);
      if (sourceWallet === "happiness") {
        if (amt > ws.unallocatedHappiness) {
          error = `Only ₹${Math.round(ws.unallocatedHappiness)} unallocated in Happiness Fund (or choose another pocket).`;
          return prev;
        }
      } else {
        const srcBal = ws.wallets[sourceWallet]?.balance ?? 0;
        if (amt > srcBal) {
          error = `Insufficient balance in ${ws.wallets[sourceWallet]?.name || sourceWallet}.`;
          return prev;
        }
      }

      const trList = [...(prev.walletTransfers || [])];
      if (sourceWallet !== "happiness") {
        trList.push({
          id: makeId(),
          fromWallet: sourceWallet,
          toWallet: "happiness",
          amount: amt,
          date: date || todayISO(),
          note: note ? `Goal: ${note}` : "Moved to Happiness Goal",
          createdAt: nowISO(),
        });
      }

      const contribution = {
        id: makeId(),
        type: "deposit",
        amount: amt,
        date: date || todayISO(),
        sourceWallet,
        note: (note || "").trim(),
        createdAt: nowISO(),
      };

      const happinessGoals = (prev.happinessGoals || []).map((g) => {
        if (g.id !== goalId) return g;
        const updated = { ...g, contributions: [contribution, ...(g.contributions || [])] };
        const prog = goalProgress(updated);
        if (prog.isTargetMet && updated.status === "active") {
          justCompleted = true;
          return { ...updated, status: "completed", completedAt: nowISO() };
        }
        return updated;
      });

      const next = { ...prev, walletTransfers: trList, happinessGoals };
      saveData(next);
      return next;
    });

    return { ok: !error, error, justCompleted };
  }, []);

  const withdrawFromGoal = useCallback((goalId, { amount, toWallet = "happiness", note = "", date }) => {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, error: "Enter a valid amount" };
    let error = null;

    setData((prev) => {
      const target = (prev.happinessGoals || []).find((g) => g.id === goalId);
      if (!target) {
        error = "Goal not found";
        return prev;
      }
      const prog = goalProgress(target);
      if (amt > prog.saved) {
        error = "Cannot withdraw more than saved in this goal";
        return prev;
      }

      const trList = [...(prev.walletTransfers || [])];
      if (toWallet !== "happiness") {
        trList.push({
          id: makeId(),
          fromWallet: "happiness",
          toWallet,
          amount: amt,
          date: date || todayISO(),
          note: note ? `From goal: ${target.name}` : `Withdrawn from ${target.name}`,
          createdAt: nowISO(),
        });
      }

      const withdrawal = {
        id: makeId(),
        type: "withdrawal",
        amount: amt,
        date: date || todayISO(),
        sourceWallet: toWallet,
        note: (note || "").trim(),
        createdAt: nowISO(),
      };

      const happinessGoals = (prev.happinessGoals || []).map((g) =>
        g.id === goalId
          ? {
              ...g,
              status: g.status === "completed" ? "active" : g.status,
              contributions: [withdrawal, ...(g.contributions || [])],
            }
          : g
      );

      const next = { ...prev, walletTransfers: trList, happinessGoals };
      saveData(next);
      return next;
    });

    return { ok: !error, error };
  }, []);

  // --- Settings & Config ---
  const updateBudgets = useCallback((patch) => {
    setData((prev) => {
      const next = { ...prev, budgets: { ...prev.budgets, ...patch } };
      saveData(next);
      return next;
    });
  }, []);

  const updateTransportSettings = useCallback((patch) => {
    setData((prev) => {
      const next = { ...prev, transportSettings: { ...prev.transportSettings, ...patch } };
      saveData(next);
      return next;
    });
  }, []);

  const updateNoSpendChallenge = useCallback((patch) => {
    setData((prev) => {
      const next = { ...prev, noSpendChallenge: { ...prev.noSpendChallenge, ...patch } };
      saveData(next);
      return next;
    });
  }, []);

  const setYearlyTarget = useCallback((year, target) => {
    setData((prev) => {
      const next = {
        ...prev,
        yearlyTargets: { ...(prev.yearlyTargets || {}), [String(year)]: Math.max(0, Number(target) || 0) },
      };
      saveData(next);
      return next;
    });
  }, []);

  const updateAllowancePlan = useCallback((patch) => {
    setData((prev) => {
      const next = { ...prev, allowancePlan: { ...(prev.allowancePlan || {}), ...patch } };
      saveData(next);
      return next;
    });
  }, []);

  const setDayMode = useCallback((iso, mode) => {
    setData((prev) => {
      const plan = prev.allowancePlan || {};
      const next = {
        ...prev,
        allowancePlan: {
          ...plan,
          dayModes: { ...(plan.dayModes || {}), [iso]: mode },
        },
      };
      saveData(next);
      return next;
    });
  }, []);

  const saveCheckin = useCallback((iso, entry) => {
    setData((prev) => {
      const next = {
        ...prev,
        checkins: {
          ...(prev.checkins || {}),
          [iso]: {
            ...entry,
            skipped: false,
            updatedAt: nowISO(),
          },
        },
      };
      saveData(next);
      return next;
    });
  }, []);

  const skipCheckin = useCallback((iso) => {
    setData((prev) => {
      const next = {
        ...prev,
        checkins: {
          ...(prev.checkins || {}),
          [iso]: { skipped: true, updatedAt: nowISO() },
        },
      };
      saveData(next);
      return next;
    });
  }, []);

  const dismissOnboarding = useCallback(() => {
    setData((prev) => {
      const next = { ...prev, onboardingDismissed: true };
      saveData(next);
      return next;
    });
  }, []);

  const restoreBackup = useCallback(
    (parsed) => {
      commit(parsed);
    },
    [commit]
  );

  const clearAll = useCallback(() => {
    clearStorage();
    const fresh = emptyAppData();
    setData(fresh);
    setSaveError(false);
  }, []);

  const today = todayISO();
  const todayDay = useMemo(() => data.days[today] || null, [data, today]);
  const walletStates = useMemo(() => calculateWalletStates(data), [data]);

  return {
    data,
    days: data.days,
    savings: data.savings,
    savingsGoal: data.savingsGoal || null,
    walletStates,
    happinessGoals: data.happinessGoals || [],
    budgets: data.budgets,
    transportSettings: data.transportSettings,
    noSpendChallenge: data.noSpendChallenge,
    allowancePlan: data.allowancePlan,
    checkins: data.checkins || {},
    yearlyTargets: data.yearlyTargets || { "2027": 12000 },
    onboardingDismissed: Boolean(data.onboardingDismissed),
    today,
    todayDay,
    saveError,
    startDay,
    setReceived,
    addIncome,
    addExpense,
    updateExpense,
    deleteExpense,
    depositSavings,
    withdrawSavings,
    coverShortfall,
    undoSavingsWithdrawal,
    setSavingsGoal,
    transferBetweenWallets,
    createHappinessGoal,
    updateHappinessGoal,
    deleteHappinessGoal,
    contributeToGoal,
    withdrawFromGoal,
    updateBudgets,
    updateTransportSettings,
    updateNoSpendChallenge,
    setYearlyTarget,
    updateAllowancePlan,
    setDayMode,
    saveCheckin,
    skipCheckin,
    dismissOnboarding,
    restoreBackup,
    clearAll,
  };
}

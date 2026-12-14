import { WALLETS } from "../types/index.js";
import { resolveExpenseWallet } from "./migration.js";

/**
 * Compute complete balances, totals, and transaction history for all 4 Money Pockets.
 * Enforces the core accounting invariant:
 * - Income allocations add to `allocated`
 * - Expenses subtract from `spent`
 * - Internal walletTransfers move money between wallets (never counted as income or expense)
 * - Legacy v1 savings transactions (`automatic`, `deposit`, `withdrawal`, `shortfall_coverage`, `reversal`)
 *   are reconciled cleanly into the `savings` wallet without double counting.
 */
export function calculateWalletStates(data) {
  const days = data?.days || {};
  const savings = data?.savings || [];
  const transfers = data?.walletTransfers || [];
  const goals = data?.happinessGoals || [];

  const state = {};
  for (const w of WALLETS) {
    state[w.id] = {
      ...w,
      allocated: 0,
      spent: 0,
      transfersIn: 0,
      transfersOut: 0,
      balance: 0,
      transactions: [],
    };
  }

  // Track which days have explicit v2 income allocations vs legacy v1 received
  const autoSavingsByDay = {};
  for (const tx of savings) {
    if (tx.type === "automatic" && tx.sourceDay) {
      autoSavingsByDay[tx.sourceDay] = (autoSavingsByDay[tx.sourceDay] || 0) + tx.amount;
    }
  }

  for (const [iso, day] of Object.entries(days)) {
    if (Array.isArray(day.incomes) && day.incomes.length > 0) {
      for (const inc of day.incomes) {
        const alloc = inc.allocations || {};
        for (const w of WALLETS) {
          const amt = Number(alloc[w.id]) || 0;
          if (amt > 0) {
            state[w.id].allocated += amt;
            state[w.id].transactions.push({
              id: `inc-${inc.id}-${w.id}`,
              kind: "allocation",
              amount: amt,
              date: iso,
              timestamp: inc.timestamp || `${iso}T12:00:00.000Z`,
              label: inc.note || "Income allocated",
            });
          }
        }
      }
    } else if (day.received > 0) {
      // Legacy v1 day: any automatic savings swept from this day is in `savings`;
      // the rest stays in College Essentials so total across pockets == received - spent.
      const swept = autoSavingsByDay[iso] || 0;
      const collegePortion = Math.max(0, day.received - swept);
      if (collegePortion > 0) {
        state.college.allocated += collegePortion;
        state.college.transactions.push({
          id: `day-rec-${iso}`,
          kind: "allocation",
          amount: collegePortion,
          date: iso,
          timestamp: `${iso}T09:00:00.000Z`,
          label: "Pocket money received",
        });
      }
    }

    for (const exp of day.expenses || []) {
      const wId = state[resolveExpenseWallet(exp)] ? resolveExpenseWallet(exp) : "college";
      state[wId].spent += exp.amount;
      state[wId].transactions.push({
        id: `exp-${exp.id}`,
        kind: "expense",
        amount: -exp.amount,
        date: iso,
        timestamp: exp.timestamp || `${iso}T12:00:00.000Z`,
        label: exp.note || exp.category,
        category: exp.category,
      });
    }
  }

  // Reconcile savings ledger entries into Savings Wallet
  for (const tx of savings) {
    if (tx.type === "automatic" || tx.type === "deposit" || tx.type === "reversal") {
      state.savings.allocated += tx.amount;
      state.savings.transactions.push({
        id: `sav-${tx.id}`,
        kind: "savings_in",
        amount: tx.amount,
        date: tx.date,
        timestamp: tx.createdAt || `${tx.date}T12:00:00.000Z`,
        label: tx.description || "Saved",
      });
    } else if (tx.type === "withdrawal" || tx.type === "shortfall_coverage") {
      state.savings.spent += tx.amount;
      state.savings.transactions.push({
        id: `sav-${tx.id}`,
        kind: "savings_out",
        amount: -tx.amount,
        date: tx.date,
        timestamp: tx.createdAt || `${tx.date}T12:00:00.000Z`,
        label: tx.description || "Savings used",
      });
    }
  }

  // Apply internal wallet transfers (never income, never expense)
  for (const tr of transfers) {
    if (!state[tr.fromWallet] || !state[tr.toWallet]) continue;
    state[tr.fromWallet].transfersOut += tr.amount;
    state[tr.toWallet].transfersIn += tr.amount;
    state[tr.fromWallet].transactions.push({
      id: `tr-out-${tr.id}`,
      kind: "transfer_out",
      amount: -tr.amount,
      date: tr.date,
      timestamp: tr.createdAt || `${tr.date}T12:00:00.000Z`,
      label: tr.note || `Moved to ${state[tr.toWallet].shortName}`,
    });
    state[tr.toWallet].transactions.push({
      id: `tr-in-${tr.id}`,
      kind: "transfer_in",
      amount: tr.amount,
      date: tr.date,
      timestamp: tr.createdAt || `${tr.date}T12:00:00.000Z`,
      label: tr.note || `Moved from ${state[tr.fromWallet].shortName}`,
    });
  }

  for (const w of WALLETS) {
    const s = state[w.id];
    s.balance = s.allocated + s.transfersIn - s.spent - s.transfersOut;
    s.transactions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  // Earmarked goal funds inside Happiness Fund
  const goalSavedTotal = goals.reduce((sum, g) => {
    if (g.status === "archived") return sum;
    const net = (g.contributions || []).reduce(
      (gs, c) => gs + (c.type === "withdrawal" ? -c.amount : c.amount),
      0
    );
    return sum + Math.max(0, net);
  }, 0);

  const availableMoney = state.college.balance + state.enjoyment.balance;
  const confirmedSavings = state.savings.balance;
  const happinessBalance = state.happiness.balance;
  const totalNetWorth = availableMoney + confirmedSavings + happinessBalance;

  return {
    wallets: state,
    list: WALLETS.map((w) => state[w.id]),
    availableMoney,
    confirmedSavings,
    happinessBalance,
    goalSavedTotal,
    unallocatedHappiness: Math.max(0, happinessBalance - goalSavedTotal),
    totalNetWorth,
  };
}

export function validateWalletTransfer(fromWallet, toWallet, amountInput, walletStates) {
  if (!fromWallet || !toWallet) return "Select both source and destination pockets";
  if (fromWallet === toWallet) return "Source and destination pockets must be different";
  const amt = typeof amountInput === "number" ? amountInput : parseFloat(amountInput);
  if (!Number.isFinite(amt) || amt <= 0) return "Enter an amount greater than zero";
  const fromBalance = walletStates?.wallets?.[fromWallet]?.balance ?? 0;
  if (amt > fromBalance) {
    return `Insufficient balance in ${walletStates?.wallets?.[fromWallet]?.name || fromWallet}`;
  }
  return null;
}

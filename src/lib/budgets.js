import { daySpent, aggregate, categoryTotals } from "./calculations.js";
import { monthDates, weekDates, toISO } from "./dates.js";
import { CATEGORY_MAP } from "../types/index.js";

/**
 * Evaluate all configured budgets (daily, weekly, monthly, and per-category)
 * and return structured status + non-blocking alerts based on user thresholds.
 */
export function evaluateBudgets(days, budgets, refDate = new Date()) {
  if (!budgets) return { items: [], alerts: [] };
  const today = toISO(refDate);
  const thresholds = budgets.warningThresholds || { gentle: 70, warning: 90, reached: 100 };

  const weekList = weekDates(refDate).filter((d) => d <= today);
  const monthList = monthDates(refDate.getFullYear(), refDate.getMonth()).filter((d) => d <= today);

  const todaySpent = daySpent(days[today]);
  const weekSpent = aggregate(days, weekList).spent;
  const monthSpent = aggregate(days, monthList).spent;
  const monthCats = Object.fromEntries(categoryTotals(days, monthList).map((c) => [c.category, c.amount]));

  const items = [];
  const pushItem = (id, label, limit, spent, scope) => {
    if (!limit || limit <= 0) return;
    const pct = (spent / limit) * 100;
    let level = "ok";
    if (pct >= thresholds.reached) level = "reached";
    else if (pct >= thresholds.warning) level = "warning";
    else if (pct >= thresholds.gentle) level = "gentle";
    items.push({ id, label, limit, spent, remaining: Math.max(0, limit - spent), pct, level, scope });
  };

  pushItem("daily", "Daily Spending", budgets.daily, todaySpent, "Today");
  pushItem("weekly", "Weekly Spending", budgets.weekly, weekSpent, "This week");
  pushItem("monthly", "Monthly Spending", budgets.monthly, monthSpent, "This month");

  for (const [catId, limit] of Object.entries(budgets.categories || {})) {
    const cat = CATEGORY_MAP[catId];
    if (cat && limit > 0) {
      pushItem(`cat-${catId}`, `${cat.icon} ${cat.label}`, limit, monthCats[catId] || 0, "This month");
    }
  }

  const alerts = items
    .filter((item) => item.level !== "ok")
    .sort((a, b) => b.pct - a.pct);

  return { items, alerts };
}

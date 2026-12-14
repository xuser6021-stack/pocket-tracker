import * as XLSX from "xlsx";
import { daySpent, daySaved, savingsRate, categoryTotals } from "./calculations.js";
import { CATEGORY_MAP, DEFAULT_CATEGORY } from "../types/index.js";
import { MONTH_NAMES, formatTime } from "./dates.js";

function categoryLabel(id) {
  return (CATEGORY_MAP[id] || CATEGORY_MAP[DEFAULT_CATEGORY]).label;
}

/**
 * Build the 3-sheet workbook (Summary / Expenses / Categories) for a
 * set of dates and trigger a download. Returns false (no throw) if
 * there's nothing to export, so the caller can show a friendly message.
 */
export function exportWorkbook(days, dates, filename) {
  const sortedDates = [...dates].filter((d) => days[d]).sort();
  if (sortedDates.length === 0) return false;

  try {
    const summaryRows = sortedDates.map((iso) => {
      const day = days[iso];
      const spent = daySpent(day);
      const saved = daySaved(day);
      return {
        Date: iso,
        Received: day.received,
        Spent: spent,
        Saved: saved,
        "Savings %": Number(savingsRate(day.received, spent).toFixed(1)),
      };
    });
    const totalReceived = summaryRows.reduce((s, r) => s + r.Received, 0);
    const totalSpent = summaryRows.reduce((s, r) => s + r.Spent, 0);
    summaryRows.push({
      Date: "TOTAL",
      Received: totalReceived,
      Spent: totalSpent,
      Saved: totalReceived - totalSpent,
      "Savings %": Number(savingsRate(totalReceived, totalSpent).toFixed(1)),
    });

    const expenseRows = [];
    sortedDates.forEach((iso) => {
      days[iso].expenses.forEach((e) => {
        expenseRows.push({
          Date: iso,
          Time: formatTime(e.timestamp),
          Category: categoryLabel(e.category),
          Note: e.note || "",
          Amount: e.amount,
        });
      });
    });

    const catRows = categoryTotals(days, sortedDates).map((c) => ({
      Category: categoryLabel(c.category),
      Total: c.amount,
      Percentage: Number(c.pct.toFixed(1)),
    }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), "Summary");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expenseRows), "Expenses");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(catRows), "Categories");
    XLSX.writeFile(wb, filename);
    return true;
  } catch {
    return false;
  }
}

export function exportCSV(days, dates, filename) {
  const sortedDates = [...dates].filter((d) => days[d]).sort();
  if (sortedDates.length === 0) return false;
  try {
    const rows = [["Date", "Time", "Category", "Note", "Amount"]];
    sortedDates.forEach((iso) => {
      days[iso].expenses.forEach((e) => {
        rows.push([iso, formatTime(e.timestamp), categoryLabel(e.category), e.note || "", e.amount]);
      });
    });
    const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export function monthExportFilename(year, month) {
  return `PocketTracker_${MONTH_NAMES[month]}_${year}.xlsx`;
}

export function downloadJSON(text, filename) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

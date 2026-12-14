import { useState } from "react";
import { CATEGORY_MAP, DEFAULT_CATEGORY, WALLET_MAP, WORTH_IT_MAP } from "../../types/index.js";
import { resolveExpenseWallet } from "../../lib/migration.js";
import { fmt } from "../../lib/format.js";
import { formatTime } from "../../lib/dates.js";
import { ConfirmDialog } from "../ui/ConfirmDialog.jsx";
import { ExpenseForm } from "../ExpenseForm/ExpenseForm.jsx";
import { EmptyState } from "../ui/EmptyState.jsx";
import "./ExpenseList.css";

export function ExpenseList({ expenses, onEdit, onDelete, readOnly = false, title = "Today's Expenses" }) {
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  if (!expenses || expenses.length === 0) {
    return <EmptyState icon="🧾" title="No expenses yet" subtitle="Add your first expense above." />;
  }

  return (
    <div className="expense-list">
      {title && <div className="expense-list-title">{title}</div>}
      {expenses.map((e) => {
        const cat = CATEGORY_MAP[e.category] || CATEGORY_MAP[DEFAULT_CATEGORY];
        const wallet = WALLET_MAP[resolveExpenseWallet(e)];
        const worth = e.worthIt ? WORTH_IT_MAP[e.worthIt] : null;
        const isEditing = editingId === e.id;
        return (
          <div key={e.id} className="expense-item pt-fade-up">
            {isEditing ? (
              <ExpenseForm
                initial={{
                  amount: e.amount,
                  note: e.note,
                  category: e.category,
                  walletId: e.walletId,
                  worthIt: e.worthIt,
                  transportMode: e.transportMode,
                  distanceKm: e.distanceKm,
                }}
                submitLabel="Save"
                onCancel={() => setEditingId(null)}
                onSubmit={(values) => { onEdit(e.id, values); setEditingId(null); }}
              />
            ) : (
              <>
                <span className="expense-item-icon" aria-hidden="true" style={{ background: cat.bg, color: cat.fg }}>{cat.icon}</span>
                <span className="expense-item-body">
                  <span className="expense-item-note">{e.note || cat.label}</span>
                  <span className="expense-item-meta">
                    {cat.label}
                    {e.transportMode ? ` (${e.transportMode}${e.distanceKm ? ` · ${e.distanceKm} km` : ""})` : ""}
                    {wallet ? ` · ${wallet.shortName}` : ""}
                    {" · "}
                    {formatTime(e.timestamp)}
                    {worth ? ` · ${worth.short}` : ""}
                  </span>
                </span>
                <span className="expense-item-amount">{fmt(e.amount)}</span>
                {!readOnly && (
                  <span className="expense-item-actions">
                    <button className="expense-icon-btn" onClick={() => setEditingId(e.id)} aria-label={`Edit ${e.note || cat.label}`}>
                      ✏️
                    </button>
                    <button className="expense-icon-btn expense-icon-btn--danger" onClick={() => setDeletingId(e.id)} aria-label={`Delete ${e.note || cat.label}`}>
                      ✕
                    </button>
                  </span>
                )}
              </>
            )}
          </div>
        );
      })}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete this expense?"
        message="This can't be undone."
        confirmLabel="Delete"
        onCancel={() => setDeletingId(null)}
        onConfirm={() => { onDelete(deletingId); setDeletingId(null); }}
      />
    </div>
  );
}

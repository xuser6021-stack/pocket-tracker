import { useRef, useState } from "react";
import { CATEGORIES, DEFAULT_CATEGORY } from "../../types/index.js";
import { Button } from "../ui/Button.jsx";
import "./ExpenseForm.css";

/**
 * @param {(values: {amount:number, note:string, category:string}) => void} onSubmit
 * @param {{amount:number|string, note:string, category:string}} [initial]
 * @param {boolean} [compact] - true for the always-visible "add expense" form, used also for edit mode
 * @param {() => void} [onCancel]
 */
export function ExpenseForm({ onSubmit, initial, submitLabel = "Add Expense", onCancel }) {
  const [amount, setAmount] = useState(initial?.amount != null ? String(initial.amount) : "");
  const [note, setNote] = useState(initial?.note || "");
  const [category, setCategory] = useState(initial?.category || DEFAULT_CATEGORY);
  const [error, setError] = useState("");
  const amountRef = useRef(null);

  const submit = () => {
    const v = parseFloat(amount);
    if (!v || v <= 0) {
      setError("Enter a valid amount");
      amountRef.current?.focus();
      return;
    }
    onSubmit({ amount: v, note: note.trim(), category });
    setAmount("");
    setNote("");
    setCategory(DEFAULT_CATEGORY);
    setError("");
    amountRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="expense-form">
      <div className="expense-form-row">
        <label className="expense-amount-box">
          <span className="expense-amount-prefix">₹</span>
          <input
            ref={amountRef}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setError(""); }}
            onKeyDown={onKeyDown}
            aria-label="Expense amount"
          />
        </label>
        <input
          className="expense-note-input"
          type="text"
          placeholder="What was it for? (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Expense note"
        />
      </div>

      <div className="expense-category-grid" role="radiogroup" aria-label="Category">
        {CATEGORIES.map((c) => {
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`expense-chip ${active ? "expense-chip--active" : ""}`}
              onClick={() => setCategory(c.id)}
            >
              <span
                className="expense-chip-icon"
                aria-hidden="true"
                style={active ? undefined : { background: c.bg, color: c.fg }}
              >
                {c.icon}
              </span>
              {c.label}
            </button>
          );
        })}
      </div>

      {error && <div className="expense-error" role="alert">{error}</div>}

      <div className="expense-form-actions">
        {onCancel && <Button variant="ghost" onClick={onCancel} type="button">Cancel</Button>}
        <Button onClick={submit} type="button" className={onCancel ? "" : "pt-btn--full"}>{submitLabel}</Button>
      </div>
    </div>
  );
}

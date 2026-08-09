import { useEffect, useRef, useState } from "react";
import { fmt } from "../../lib/format.js";
import { validateDepositAmount, validateWithdrawalAmount } from "../../lib/savings.js";
import { Button } from "../ui/Button.jsx";
import "../ui/ui.css";
import "./SavingsModal.css";

/**
 * Shared modal for the two manual Savings Wallet actions.
 * @param {"withdrawal"|"deposit"} mode
 * @param {boolean} open
 * @param {number} available - current savings balance (used as the withdrawal cap)
 * @param {(amount:number, description:string) => boolean} onConfirm - returns false to keep the modal open (e.g. a race made the amount invalid)
 * @param {() => void} onCancel
 */
export function SavingsModal({ mode, open, available = 0, onConfirm, onCancel }) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const amountRef = useRef(null);

  const isWithdrawal = mode === "withdrawal";
  const title = isWithdrawal ? "Use Savings" : "Add to Savings";
  const reasonLabel = isWithdrawal ? "Reason" : "Note";
  const confirmLabel = isWithdrawal ? "Use Savings" : "Add to Savings";

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setReason("");
    setError("");
    setSubmitting(false);
    amountRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  const submit = () => {
    if (submitting) return;
    const msg = isWithdrawal ? validateWithdrawalAmount(amount, available) : validateDepositAmount(amount);
    if (msg) {
      setError(msg);
      amountRef.current?.focus();
      return;
    }
    setSubmitting(true);
    const ok = onConfirm(parseFloat(amount), reason.trim());
    if (ok === false) {
      setSubmitting(false);
      setError(`You only have ${fmt(available)} available in savings.`);
      return;
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="pt-dialog-overlay" role="presentation" onClick={onCancel}>
      <div
        className="pt-dialog savings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="savings-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="savings-modal-title">{title}</h3>

        {isWithdrawal && (
          <div className="savings-modal-available">
            <span>Available</span>
            <strong>{fmt(available)}</strong>
          </div>
        )}

        <label className="savings-modal-field">
          <span>Amount</span>
          <div className="savings-modal-amount-box">
            <span className="savings-modal-amount-prefix">₹</span>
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
              aria-label="Amount"
            />
          </div>
        </label>

        <label className="savings-modal-field">
          <span>{reasonLabel}</span>
          <input
            type="text"
            className="savings-modal-reason-input"
            placeholder={isWithdrawal ? "What's it for? (optional)" : "Optional note"}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={reasonLabel}
          />
        </label>

        {error && <div className="savings-modal-error" role="alert">{error}</div>}

        <div className="pt-dialog-actions">
          <Button variant="ghost" onClick={onCancel} type="button">Cancel</Button>
          <Button onClick={submit} type="button" disabled={submitting}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

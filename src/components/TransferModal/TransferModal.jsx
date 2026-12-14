import { useEffect, useState } from "react";
import { WALLETS } from "../../types/index.js";
import { fmt } from "../../lib/format.js";
import { Button } from "../ui/Button.jsx";
import "./TransferModal.css";

export function TransferModal({ open, walletStates, initialFrom = "college", initialTo = "savings", onConfirm, onCancel }) {
  const [fromWallet, setFromWallet] = useState(initialFrom);
  const [toWallet, setToWallet] = useState(initialTo);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setFromWallet(initialFrom);
    setToWallet(initialTo);
    setAmount("");
    setNote("");
    setError("");
  }, [open, initialFrom, initialTo]);

  if (!open) return null;

  const fromBal = walletStates?.wallets?.[fromWallet]?.balance ?? 0;

  const submit = () => {
    const res = onConfirm({ fromWallet, toWallet, amount: parseFloat(amount), note });
    if (res && !res.ok) {
      setError(res.error || "Invalid transfer");
    }
  };

  return (
    <div className="pt-dialog-overlay" onClick={onCancel}>
      <div className="pt-dialog transfer-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Transfer Between Pockets">
        <h3>Move Money Between Pockets</h3>
        <p className="transfer-subtitle">Internal transfer only — never counted as new income or spending.</p>

        <div className="transfer-select-grid">
          <label className="transfer-field">
            <span>From</span>
            <select value={fromWallet} onChange={(e) => { setFromWallet(e.target.value); setError(""); }}>
              {WALLETS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.icon} {w.shortName} ({fmt(walletStates?.wallets?.[w.id]?.balance ?? 0)})
                </option>
              ))}
            </select>
          </label>

          <label className="transfer-field">
            <span>To</span>
            <select value={toWallet} onChange={(e) => { setToWallet(e.target.value); setError(""); }}>
              {WALLETS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.icon} {w.shortName} ({fmt(walletStates?.wallets?.[w.id]?.balance ?? 0)})
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="transfer-amount-box">
          <span>₹</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            placeholder="0"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setError(""); }}
            autoFocus
          />
          <button type="button" className="transfer-max-btn" onClick={() => setAmount(String(Math.max(0, fromBal)))}>
            Max
          </button>
        </label>

        <input
          type="text"
          className="transfer-note-input"
          placeholder="Reason (optional, e.g. Moving extra to Happiness Fund)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        {error && <div className="transfer-error" role="alert">{error}</div>}

        <div className="pt-dialog-actions">
          <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
          <Button type="button" onClick={submit}>Move Money</Button>
        </div>
      </div>
    </div>
  );
}

import { useRef, useState } from "react";
import { CATEGORIES, CATEGORY_MAP, DEFAULT_CATEGORY, TRANSPORT_MODES, WALLETS, WORTH_IT_OPTIONS } from "../../types/index.js";
import { Button } from "../ui/Button.jsx";
import "./ExpenseForm.css";

function defaultWalletForCat(catId) {
  return CATEGORY_MAP[catId]?.defaultWallet || "college";
}

export function ExpenseForm({ onSubmit, initial, submitLabel = "Add Expense", onCancel }) {
  const [amount, setAmount] = useState(initial?.amount != null ? String(initial.amount) : "");
  const [note, setNote] = useState(initial?.note || "");
  const [category, setCategory] = useState(initial?.category || DEFAULT_CATEGORY);
  const [walletId, setWalletId] = useState(initial?.walletId || defaultWalletForCat(initial?.category || DEFAULT_CATEGORY));
  const [walletTouched, setWalletTouched] = useState(Boolean(initial?.walletId));
  const [transportMode, setTransportMode] = useState(initial?.transportMode || "bus");
  const [distanceKm, setDistanceKm] = useState(initial?.distanceKm != null ? String(initial.distanceKm) : "");
  const [worthIt, setWorthIt] = useState(initial?.worthIt || null);
  const [error, setError] = useState("");
  const amountRef = useRef(null);

  const handleCategoryChange = (catId) => {
    setCategory(catId);
    if (!walletTouched) {
      setWalletId(defaultWalletForCat(catId));
    }
  };

  const submit = () => {
    const v = parseFloat(amount);
    if (!v || v <= 0) {
      setError("Enter a valid amount");
      amountRef.current?.focus();
      return;
    }
    const km = parseFloat(distanceKm);
    onSubmit({
      amount: v,
      note: note.trim(),
      category,
      walletId,
      worthIt,
      transportMode: category === "transport" ? transportMode : null,
      distanceKm: category === "transport" && Number.isFinite(km) && km > 0 ? km : null,
    });
    setAmount("");
    setNote("");
    setCategory(DEFAULT_CATEGORY);
    setWalletId(defaultWalletForCat(DEFAULT_CATEGORY));
    setWalletTouched(false);
    setTransportMode("bus");
    setDistanceKm("");
    setWorthIt(null);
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
              onClick={() => handleCategoryChange(c.id)}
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

      {category === "transport" && (
        <div className="expense-transport-row">
          <div className="expense-sub-pills" role="radiogroup" aria-label="Transport mode">
            {TRANSPORT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`expense-mini-pill ${transportMode === m.id ? "is-active" : ""}`}
                onClick={() => setTransportMode(m.id)}
              >
                {m.icon} {m.label}
              </button>
            ))}
          </div>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            className="expense-km-input"
            placeholder="km (opt)"
            value={distanceKm}
            onChange={(e) => setDistanceKm(e.target.value)}
            aria-label="Distance in km"
          />
        </div>
      )}

      <div className="expense-extras-row">
        <label className="expense-pocket-select">
          <span>Pocket</span>
          <select
            value={walletId}
            onChange={(e) => { setWalletId(e.target.value); setWalletTouched(true); }}
          >
            {WALLETS.map((w) => (
              <option key={w.id} value={w.id}>{w.icon} {w.shortName}</option>
            ))}
          </select>
        </label>

        <div className="expense-worth-pills" aria-label="Worth it? (optional)">
          {WORTH_IT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`expense-mini-pill ${worthIt === opt.id ? "is-active" : ""}`}
              onClick={() => setWorthIt(worthIt === opt.id ? null : opt.id)}
              title="Optional: Was this spending worth it?"
            >
              {opt.short}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="expense-error" role="alert">{error}</div>}

      <div className="expense-form-actions">
        {onCancel && <Button variant="ghost" onClick={onCancel} type="button">Cancel</Button>}
        <Button onClick={submit} type="button" className={onCancel ? "" : "pt-btn--full"}>{submitLabel}</Button>
      </div>
    </div>
  );
}

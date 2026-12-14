import { useEffect, useState } from "react";
import { ALLOCATION_PRESETS, INCOME_SOURCES, WALLETS } from "../../types/index.js";
import { fmt } from "../../lib/format.js";
import { Button } from "../ui/Button.jsx";
import "./IncomeModal.css";

const QUICK_INCOME = [150, 200, 500, 1000];

function suggestSplit(amount, source) {
  const num = Number(amount) || 0;
  if (num <= 0) return { college: 0, enjoyment: 0, savings: 0, happiness: 0 };
  const preset = ALLOCATION_PRESETS[source] || ALLOCATION_PRESETS.college_day;
  const college = Math.round(num * preset.college);
  const enjoyment = Math.round(num * preset.enjoyment);
  const savings = Math.round(num * preset.savings);
  const happiness = Math.max(0, num - college - enjoyment - savings);
  return { college, enjoyment, savings, happiness };
}

export function IncomeModal({ open, onConfirm, onCancel }) {
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("college_day");
  const [note, setNote] = useState("");
  const [allocMode, setAllocMode] = useState("smart"); // "smart" | "skip"
  const [alloc, setAlloc] = useState({ college: 0, enjoyment: 0, savings: 0, happiness: 0 });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setSource("college_day");
    setNote("");
    setAllocMode("smart");
    setAlloc({ college: 0, enjoyment: 0, savings: 0, happiness: 0 });
    setError("");
  }, [open]);

  if (!open) return null;

  const numAmount = parseFloat(amount) || 0;
  const allocatedSum = alloc.college + alloc.enjoyment + alloc.savings + alloc.happiness;
  const remaining = numAmount - allocatedSum;

  const applyPreset = (amtVal, srcVal) => {
    setAlloc(suggestSplit(amtVal, srcVal));
    setAllocMode("smart");
  };

  const handleAmountChange = (val) => {
    setAmount(val);
    setError("");
    if (allocMode === "smart") {
      setAlloc(suggestSplit(val, source));
    }
  };

  const handleSourceChange = (src) => {
    setSource(src);
    if (allocMode === "smart") {
      setAlloc(suggestSplit(amount, src));
    }
  };

  const handleAllocChange = (walletId, raw) => {
    const v = Math.max(0, parseFloat(raw) || 0);
    setAlloc((prev) => ({ ...prev, [walletId]: v }));
    setError("");
  };

  const submit = () => {
    if (!(numAmount > 0)) {
      setError("Enter a valid income amount");
      return;
    }

    let finalAlloc;
    if (allocMode === "skip") {
      finalAlloc = { college: numAmount, enjoyment: 0, savings: 0, happiness: 0 };
    } else {
      if (allocatedSum > numAmount + 0.01) {
        setError(`Allocated total (${fmt(allocatedSum)}) exceeds ${fmt(numAmount)}`);
        return;
      }
      // Put any unallocated remainder into College Essentials (available money)
      finalAlloc = {
        ...alloc,
        college: alloc.college + Math.max(0, remaining),
      };
    }

    onConfirm({ amount: numAmount, source, note, allocations: finalAlloc });
  };

  return (
    <div className="pt-dialog-overlay" onClick={onCancel}>
      <div className="pt-dialog income-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Add Income">
        <div className="income-modal-head">
          <h3>Add Income</h3>
          <button type="button" className="income-close-btn" onClick={onCancel} aria-label="Close">✕</button>
        </div>

        <div className="income-source-grid">
          {INCOME_SOURCES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`income-source-chip ${source === s.id ? "income-source-chip--active" : ""}`}
              onClick={() => handleSourceChange(s.id)}
            >
              <span>{s.icon}</span>
              <div>
                <strong>{s.label}</strong>
                <small>{s.hint}</small>
              </div>
            </button>
          ))}
        </div>

        <div className="income-amount-row">
          <span className="income-rupee">₹</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            placeholder="200"
            value={amount}
            onChange={(e) => handleAmountChange(e.target.value)}
            autoFocus
            aria-label="Income amount"
          />
        </div>

        <div className="income-quick-row">
          {QUICK_INCOME.map((q) => (
            <button
              key={q}
              type="button"
              className="income-quick-chip"
              onClick={() => {
                setAmount(String(q));
                if (allocMode === "smart") setAlloc(suggestSplit(q, source));
                setError("");
              }}
            >
              {fmt(q)}
            </button>
          ))}
        </div>

        <input
          type="text"
          className="income-note-input"
          placeholder="Note (e.g. Mom sent, Tuesday allowance)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="income-alloc-header">
          <span>Pocket Allocation</span>
          <div className="income-alloc-modes">
            <button
              type="button"
              className={`income-mode-btn ${allocMode === "smart" ? "is-active" : ""}`}
              onClick={() => applyPreset(numAmount, source)}
            >
              Suggested
            </button>
            <button
              type="button"
              className={`income-mode-btn ${allocMode === "skip" ? "is-active" : ""}`}
              onClick={() => setAllocMode("skip")}
            >
              Skip (Keep Available)
            </button>
          </div>
        </div>

        {allocMode === "smart" ? (
          <div className="income-alloc-list">
            {WALLETS.map((w) => (
              <label key={w.id} className="income-alloc-row">
                <span className="income-alloc-label">
                  <span>{w.icon}</span> {w.shortName}
                </span>
                <div className="income-alloc-input-wrap">
                  <span>₹</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={alloc[w.id] || ""}
                    placeholder="0"
                    onChange={(e) => handleAllocChange(w.id, e.target.value)}
                  />
                </div>
              </label>
            ))}
            {numAmount > 0 && remaining > 0 && (
              <p className="income-alloc-hint">
                {fmt(remaining)} unallocated — will stay in College Essentials (Available).
              </p>
            )}
          </div>
        ) : (
          <p className="income-alloc-hint">
            Full {fmt(numAmount)} will be added to College Essentials as available money. You can move it anytime.
          </p>
        )}

        {error && <div className="income-error" role="alert">{error}</div>}

        <div className="pt-dialog-actions">
          <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
          <Button type="button" onClick={submit}>Save Income</Button>
        </div>
      </div>
    </div>
  );
}

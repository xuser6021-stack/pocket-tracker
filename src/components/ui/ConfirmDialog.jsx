import { useEffect, useRef } from "react";
import { Button } from "./Button.jsx";
import "./ui.css";

export function ConfirmDialog({ open, title, message, confirmLabel = "Delete", cancelLabel = "Cancel", danger = true, onConfirm, onCancel }) {
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="pt-dialog-overlay" role="presentation" onClick={onCancel}>
      <div
        className="pt-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="pt-dialog-title"
        aria-describedby="pt-dialog-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="pt-dialog-title">{title}</h3>
        <p id="pt-dialog-desc">{message}</p>
        <div className="pt-dialog-actions">
          <Button variant="ghost" onClick={onCancel}>{cancelLabel}</Button>
          <Button ref={confirmRef} variant={danger ? "danger" : "primary"} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

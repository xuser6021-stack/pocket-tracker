import { useCallback, useRef, useState } from "react";
import "./ui.css";

export function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef(null);

  const flash = useCallback((msg) => {
    setMessage(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 2200);
  }, []);

  return { message, flash };
}

export function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="pt-toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}

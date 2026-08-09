import { useCallback, useEffect, useState } from "react";
import { loadThemePreference, saveThemePreference } from "./storage.js";

export function useTheme() {
  const [preference, setPreference] = useState(() => loadThemePreference());
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const resolved = preference === "system" ? (systemDark ? "dark" : "light") : preference;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolved);
  }, [resolved]);

  const setThemePreference = useCallback((pref) => {
    setPreference(pref);
    saveThemePreference(pref);
  }, []);

  return { preference, resolved, setThemePreference };
}

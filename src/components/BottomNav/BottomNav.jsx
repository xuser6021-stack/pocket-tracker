import { Home, Wallet, Sparkles, BarChart3, MoreHorizontal } from "lucide-react";
import "./BottomNav.css";

export const TABS = [
  { id: "today", label: "Today", icon: Home },
  { id: "pockets", label: "Pockets", icon: Wallet },
  { id: "happiness", label: "Happiness", icon: Sparkles },
  { id: "insights", label: "Insights", icon: BarChart3 },
  { id: "more", label: "More", icon: MoreHorizontal },
];

export function BottomNav({ tab, onChange }) {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = tab === t.id;
        return (
          <button
            key={t.id}
            className={`bottom-nav-item ${active ? "bottom-nav-item--active" : ""}`}
            onClick={() => onChange(t.id)}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={20} strokeWidth={active ? 2.4 : 2} />
            <span>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

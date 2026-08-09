import { Wallet, CalendarRange, CalendarDays, Grid3x3, PiggyBank, MoreHorizontal } from "lucide-react";
import "./BottomNav.css";

export const TABS = [
  { id: "today", label: "Today", icon: Wallet },
  { id: "week", label: "Week", icon: CalendarRange },
  { id: "month", label: "Month", icon: Grid3x3 },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "savings", label: "Savings", icon: PiggyBank },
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

import "./ui.css";

export function EmptyState({ icon = "🌱", title, subtitle }) {
  return (
    <div className="pt-empty">
      <div className="pt-empty-icon" aria-hidden="true">{icon}</div>
      <div className="pt-empty-title">{title}</div>
      {subtitle && <div className="pt-empty-sub">{subtitle}</div>}
    </div>
  );
}

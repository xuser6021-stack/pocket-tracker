import "./StatCard.css";

export function StatCard({ label, value, tone = "default", emphasis = false, icon: Icon }) {
  return (
    <div className={`pt-card stat-card ${emphasis ? "stat-card--emphasis" : ""} stat-card--${tone}`}>
      {Icon && (
        <span className="stat-card-icon" aria-hidden="true">
          <Icon size={15} strokeWidth={2.4} />
        </span>
      )}
      <span className="stat-card-label">{label}</span>
      <span className="stat-card-value">{value}</span>
    </div>
  );
}

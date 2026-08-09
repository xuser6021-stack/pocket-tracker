import { CATEGORY_MAP, DEFAULT_CATEGORY } from "../../types/index.js";
import { fmt } from "../../lib/format.js";
import { EmptyState } from "../ui/EmptyState.jsx";
import "./CategoryBreakdown.css";

/** @param {Array<{category:string, amount:number, pct:number}>} totals */
export function CategoryBreakdown({ totals, title = "Where your money went" }) {
  if (!totals || totals.length === 0) {
    return <EmptyState icon="📊" title="Nothing to break down yet" subtitle="Categories will show up here once you log expenses." />;
  }
  const max = totals[0].amount;

  return (
    <div className="cat-breakdown">
      {title && <div className="cat-breakdown-title">{title}</div>}
      {totals.map((t) => {
        const cat = CATEGORY_MAP[t.category] || CATEGORY_MAP[DEFAULT_CATEGORY];
        return (
          <div key={t.category} className="cat-row">
            <span className="cat-row-icon" aria-hidden="true" style={{ background: cat.bg, color: cat.fg }}>{cat.icon}</span>
            <span className="cat-row-label">{cat.label}</span>
            <span className="cat-row-amount">{fmt(t.amount)}</span>
            <span className="cat-row-track">
              <span className="cat-row-fill" style={{ width: `${Math.max(4, (t.amount / max) * 100)}%`, background: cat.fg }} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { fmt } from "../../lib/format.js";
import "./MonthlyChart.css";

/** @param {Array<{label:string, received:number, spent:number, saved:number}>} data */
export function MonthlyChart({ data }) {
  return (
    <div className="monthly-chart">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            formatter={(value, name) => [fmt(value), name.charAt(0).toUpperCase() + name.slice(1)]}
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }}
          />
          <Legend
            verticalAlign="top"
            height={28}
            iconType="circle"
            iconSize={8}
            formatter={(v) => <span style={{ color: "var(--text-muted)", fontSize: 11.5 }}>{v.charAt(0).toUpperCase() + v.slice(1)}</span>}
          />
          <Bar dataKey="spent" fill="var(--danger)" radius={[5, 5, 0, 0]} maxBarSize={26} opacity={0.85} />
          <Bar dataKey="saved" fill="var(--success)" radius={[5, 5, 0, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

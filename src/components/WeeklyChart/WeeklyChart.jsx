import { ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { fmt } from "../../lib/format.js";
import "./WeeklyChart.css";

/** @param {Array<{label:string, spent:number, saved:number}>} data */
export function WeeklyChart({ data }) {
  return (
    <div className="weekly-chart">
      <ResponsiveContainer width="100%" height={200}>
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            formatter={(value, name) => [fmt(value), name === "spent" ? "Spent" : "Saved"]}
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }}
          />
          <Legend
            verticalAlign="top"
            height={28}
            iconType="circle"
            iconSize={8}
            formatter={(v) => <span style={{ color: "var(--text-muted)", fontSize: 11.5 }}>{v === "spent" ? "Spent" : "Saved"}</span>}
          />
          <Bar dataKey="spent" fill="var(--danger)" radius={[5, 5, 0, 0]} maxBarSize={22} opacity={0.85} />
          <Line dataKey="saved" stroke="var(--success)" strokeWidth={2.5} dot={{ r: 3, fill: "var(--success)" }} activeDot={{ r: 5 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

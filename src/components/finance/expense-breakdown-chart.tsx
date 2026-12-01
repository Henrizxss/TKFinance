"use client";

import { useReducedMotion } from "motion/react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCents } from "@/lib/finance/money";

export type CategorySlice = {
  name: string;
  cents: number;
  color: string;
};

export function ExpenseBreakdownChart({ data }: { data: CategorySlice[] }) {
  const reduceMotion = useReducedMotion();
  const total = data.reduce((sum, item) => sum + item.cents, 0);

  if (!total) {
    return (
      <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-5 text-center">
        <p className="text-sm font-medium">Sem despesas categorizadas</p>
        <p className="mt-1 text-xs text-[var(--muted)]">A distribuição será exibida conforme os lançamentos forem categorizados.</p>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative size-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="cents"
              nameKey="name"
              innerRadius={58}
              outerRadius={82}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={!reduceMotion}
              animationDuration={700}
              animationEasing="ease-out"
            >
              {data.map((slice) => <Cell key={slice.name} fill={slice.color} />)}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                color: "var(--foreground)",
                fontSize: 12,
              }}
              formatter={(value) => [formatCents(BigInt(Math.round(Number(value ?? 0)))), "Despesas"]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] text-[var(--muted)]">No período</span>
          <span className="mt-1 text-sm font-semibold">{formatCents(BigInt(Math.round(total)))}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-3">
        {data.slice(0, 5).map((slice) => (
          <li key={slice.name} className="flex min-w-0 items-center gap-2">
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
            <span className="min-w-0 flex-1 truncate text-xs text-[var(--muted)]">{slice.name}</span>
            <span className="text-xs font-medium">{Math.round((slice.cents / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

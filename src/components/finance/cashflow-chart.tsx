"use client";

import { useReducedMotion } from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCents } from "@/lib/finance/money";

export type CashflowPoint = {
  label: string;
  income: number;
  expenses: number;
};

export function CashflowChart({ data }: { data: CashflowPoint[] }) {
  const reduceMotion = useReducedMotion();

  if (!data.some((point) => point.income > 0 || point.expenses > 0)) {
    return (
      <div className="flex h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] px-6 text-center">
        <p className="text-sm font-medium">Ainda não há movimentações neste período</p>
        <p className="mt-1 text-xs text-[var(--muted)]">Quando você registrar receitas ou despesas, a evolução aparecerá aqui.</p>
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full min-w-0 sm:h-[310px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 6, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7880df" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#7880df" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d77d94" stopOpacity={0.13} />
              <stop offset="95%" stopColor="#d77d94" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            minTickGap={20}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 10 }}
            tickFormatter={(value: number) => value === 0 ? "0" : `${Math.round(value / 100) / 10}k`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              color: "var(--foreground)",
              fontSize: 12,
            }}
            formatter={(value, name) => [
              formatCents(BigInt(Math.round(Number(value ?? 0)))),
              name === "income" ? "Receitas" : "Despesas",
            ]}
            labelStyle={{ color: "var(--muted)", marginBottom: 4 }}
          />
          <Area
            type="monotone"
            dataKey="income"
            name="income"
            stroke="#7880df"
            strokeWidth={2.2}
            fill="url(#incomeFill)"
            isAnimationActive={!reduceMotion}
            animationDuration={700}
            animationEasing="ease-out"
          />
          <Area
            type="monotone"
            dataKey="expenses"
            name="expenses"
            stroke="#d77d94"
            strokeWidth={2}
            fill="url(#expenseFill)"
            isAnimationActive={!reduceMotion}
            animationDuration={700}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

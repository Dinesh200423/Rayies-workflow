"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_GRID, CHART_TEXT } from "./palette";

type Row = Record<string, string | number>;
export interface Series { key: string; label: string; color: string }

const axis = { fontSize: 12, fill: CHART_TEXT } as const;
const frame = (h: number, children: React.ReactElement) => (
  <ResponsiveContainer width="100%" height={h} initialDimension={{ width: 480, height: h }}>{children}</ResponsiveContainer>
);

/** Values lead, series names follow. */
function Tip({ active, payload, label, suffix = "" }: { active?: boolean; payload?: { name?: string; value?: number | string; color?: string; payload?: Row }[]; label?: string | number; suffix?: string }) {
  if (!active || !payload?.length) return null;
  const title = (payload[0].payload?.name as string | undefined) ?? label;
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 text-xs text-muted">{title}</p>
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2"><span className="inline-block h-0.5 w-3" style={{ background: p.color }} aria-hidden /><strong className="tnum">{p.value}{suffix}</strong><span className="text-muted">{p.name}</span></p>
      ))}
    </div>
  );
}

/** Horizontal bars. One series can be coloured per row; several series stack. */
export function HBars({ data, series, nameKey = "name", height, colorOf, suffix, max, labelWidth = 120, labels = true }: {
  data: Row[]; series: Series[]; nameKey?: string; height?: number; colorOf?: (row: Row) => string; suffix?: string; max?: number; labelWidth?: number; labels?: boolean;
}) {
  const h = height ?? Math.max(160, data.length * 30 + 30);
  return frame(h,
    <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, bottom: 4, left: 0 }} accessibilityLayer={false}>
      <CartesianGrid horizontal={false} stroke={CHART_GRID} />
      <XAxis type="number" allowDecimals={false} domain={[0, max ?? "auto"]} tick={axis} tickLine={false} axisLine={false} />
      <YAxis type="category" dataKey={nameKey} width={labelWidth} tick={axis} tickLine={false} axisLine={false} interval={0} />
      <Tooltip content={<Tip suffix={suffix} />} cursor={{ fill: "#e9edf2" }} />
      {series.map((s, i) => (
        <Bar key={s.key} dataKey={s.key} name={s.label} stackId={series.length > 1 ? "a" : undefined} fill={s.color} barSize={16} stroke="#fff" strokeWidth={series.length > 1 ? 2 : 0}
          radius={series.length > 1 ? (i === series.length - 1 ? [0, 4, 4, 0] : 0) : [0, 4, 4, 0]} isAnimationActive={false}>
          {colorOf && data.map((r, n) => <Cell key={n} fill={colorOf(r)} />)}
          {labels && series.length === 1 && <LabelList dataKey={s.key} position="right" fill="#0f1a2b" fontSize={12} formatter={(v: unknown) => `${v}${suffix ?? ""}`} />}
        </Bar>
      ))}
    </BarChart>,
  );
}

/** Vertical columns. Several series stack with a 2px gap between fills. */
export function Columns({ data, series, xKey = "name", height = 260, colorOf, stacked, labels = true }: {
  data: Row[]; series: Series[]; xKey?: string; height?: number; colorOf?: (row: Row) => string; stacked?: boolean; labels?: boolean;
}) {
  return frame(height,
    <BarChart data={data} margin={{ top: 18, right: 8, bottom: 4, left: -16 }} accessibilityLayer={false}>
      <CartesianGrid vertical={false} stroke={CHART_GRID} />
      <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={{ stroke: CHART_GRID }} interval={0} />
      <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
      <Tooltip content={<Tip />} cursor={{ fill: "#e9edf2" }} />
      {series.map((s, i) => (
        <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} stackId={stacked ? "a" : undefined} stroke="#fff" strokeWidth={stacked ? 2 : 0}
          radius={stacked ? (i === series.length - 1 ? [4, 4, 0, 0] : 0) : [4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false}>
          {colorOf && data.map((r, n) => <Cell key={n} fill={colorOf(r)} />)}
          {labels && !stacked && series.length === 1 && <LabelList dataKey={s.key} position="top" fill="#0f1a2b" fontSize={12} />}
        </Bar>
      ))}
    </BarChart>,
  );
}

export function Trend({ data, series, xKey = "label", height = 260 }: { data: Row[]; series: Series[]; xKey?: string; height?: number }) {
  return frame(height,
    <LineChart data={data} margin={{ top: 12, right: 12, bottom: 4, left: -16 }} accessibilityLayer={false}>
      <CartesianGrid vertical={false} stroke={CHART_GRID} />
      <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={{ stroke: CHART_GRID }} />
      <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
      <Tooltip content={<Tip />} cursor={{ stroke: CHART_TEXT, strokeDasharray: "3 3" }} />
      {series.map((s) => (
        <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} isAnimationActive={false}
          dot={{ r: 4, fill: s.color, stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2 }} />
      ))}
    </LineChart>,
  );
}

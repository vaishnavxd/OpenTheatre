"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const AXIS = { fontSize: 10, fill: "#8e8a83", fontFamily: "JetBrains Mono" } as const;
const GRID = "#28292e";
const SAPPHIRE = "#0059bb";
const TEAL = "#006670";
const CORAL = "#f26a4b";
const EMERALD = "#10b981";
const AMBER = "#f59e0b";
const MUTED_BG = "#1f2026";

export const CHART_PALETTE = ["#0059bb", "#006670", "#10b981", "#f26a4b", "#f59e0b", "#8e8a83"];

const tooltipStyle = {
  fontSize: 12,
  borderRadius: 12,
  backgroundColor: "#18191d",
  border: "1px solid #28292e",
  color: "#e8e3da",
  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
  padding: "8px 12px",
  fontFamily: "Inter, sans-serif",
} as const;

function Frame({ height, children }: { height: number; children: React.ReactElement }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

export function CaseVolumeChart({
  data,
  height = 210,
}: {
  data: Array<{ day: string; scheduled: number; completed: number }>;
  height?: number;
}) {
  return (
    <Frame height={height}>
      <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -22 }} barGap={3}>
        <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="day" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={32} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(0, 89, 187, 0.08)" }} />
        <Bar dataKey="scheduled" name="Scheduled" fill={MUTED_BG} radius={[4, 4, 0, 0]} maxBarSize={18} />
        <Bar dataKey="completed" name="Completed" fill={SAPPHIRE} radius={[4, 4, 0, 0]} maxBarSize={18} />
      </BarChart>
    </Frame>
  );
}

export function DurationAccuracyChart({
  data,
  height = 210,
}: {
  data: Array<{ procedure: string; scheduled: number; actual: number }>;
  height?: number;
}) {
  return (
    <Frame height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 12, bottom: 0, left: 16 }}
        barGap={2}
      >
        <CartesianGrid stroke={GRID} horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} unit="m" />
        <YAxis
          type="category"
          dataKey="procedure"
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          width={90}
        />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(0, 89, 187, 0.08)" }} />
        <Bar dataKey="scheduled" name="Scheduled" fill={MUTED_BG} radius={[0, 4, 4, 0]} maxBarSize={12} />
        <Bar dataKey="actual" name="Actual" fill={TEAL} radius={[0, 4, 4, 0]} maxBarSize={12} />
      </BarChart>
    </Frame>
  );
}

export const DurationTrendChart = DurationAccuracyChart;

export function CumulativeMinutesChart({
  data,
  height = 230,
}: {
  data: Array<{ phase: string; planned: number; actual: number }>;
  height?: number;
}) {
  return (
    <Frame height={height}>
      <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -20 }} barGap={3}>
        <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="phase" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={32} unit="m" />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(0, 89, 187, 0.08)" }} />
        <Bar dataKey="planned" name="Planned Target" fill={MUTED_BG} radius={[4, 4, 0, 0]} maxBarSize={18} />
        <Bar dataKey="actual" name="Actual Minutes" fill={SAPPHIRE} radius={[4, 4, 0, 0]} maxBarSize={18} />
      </BarChart>
    </Frame>
  );
}

export function OrUtilizationChart({
  data,
  height = 210,
}: {
  data: Array<{ room: string; utilization: number }>;
  height?: number;
}) {
  return (
    <Frame height={height}>
      <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -20 }}>
        <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="room" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={32} unit="%" domain={[0, 100]} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(0, 89, 187, 0.08)" }} />
        <Bar dataKey="utilization" name="Utilization" fill={TEAL} radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </Frame>
  );
}

export function EventMixChart({
  data,
  height = 200,
}: {
  data: Array<{ name: string; value: number }>;
  height?: number;
}) {
  return (
    <Frame height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={48}
          outerRadius={76}
          paddingAngle={3}
          stroke="#18191d"
          strokeWidth={2}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${entry.name}`} fill={CHART_PALETTE[index % CHART_PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
      </PieChart>
    </Frame>
  );
}

export const CategoryDistributionChart = EventMixChart;

export function UtilizationTrendChart({
  data,
  height = 200,
}: {
  data: Array<{ time: string; utilization: number }>;
  height?: number;
}) {
  return (
    <Frame height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
        <defs>
          <linearGradient id="utilizationGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SAPPHIRE} stopOpacity={0.25} />
            <stop offset="100%" stopColor={SAPPHIRE} stopOpacity={0.0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="time" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          width={32}
          domain={[0, 100]}
          unit="%"
        />
        <Tooltip contentStyle={tooltipStyle} />
        <Area
          type="monotone"
          dataKey="utilization"
          name="Utilization"
          stroke={SAPPHIRE}
          strokeWidth={2}
          fill="url(#utilizationGrad)"
        />
      </AreaChart>
    </Frame>
  );
}

export function MilestoneDetectionRateChart({
  data,
  height = 200,
}: {
  data: Array<{ date: string; rate: number }>;
  height?: number;
}) {
  return (
    <Frame height={height}>
      <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
        <CartesianGrid stroke={GRID} vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          width={32}
          domain={[70, 100]}
          unit="%"
        />
        <Tooltip contentStyle={tooltipStyle} />
        <Line
          type="monotone"
          dataKey="rate"
          name="Auto-detection rate"
          stroke={EMERALD}
          strokeWidth={2}
          dot={{ r: 3, fill: EMERALD }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </Frame>
  );
}

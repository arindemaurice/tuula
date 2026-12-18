"use client";

import { useId } from "react";

export interface ChartDatum {
  label: string;
  value: number;
  hint?: string;
  color?: string;
}

interface MiniAreaChartProps {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  height?: number;
  formatValue?: (val: number) => string;
  accentColor?: string;
}

/**
 * Clean, responsive, theme-aware SVG bar/area visualization requiring zero external packages.
 */
export function MiniAreaChart({
  title,
  subtitle,
  data,
  height = 190,
  formatValue = (v) => new Intl.NumberFormat("en-UG").format(v),
  accentColor = "var(--brand-primary)",
}: MiniAreaChartProps) {
  const gradId = `tuulaChart-${useId().replace(/:/g, "")}`;
  const safeData = data.length > 0 ? data : [{ label: "No data", value: 0 }];
  const maxVal = Math.max(1, ...safeData.map((d) => Math.max(0, d.value)));

  const width = 560;
  const padX = 28;
  const padTop = 18;
  const padBottom = 34;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const points = safeData.map((d, i) => {
    const x = safeData.length === 1 ? width / 2 : padX + (i / (safeData.length - 1)) * innerW;
    const y = padTop + innerH - (Math.max(0, d.value) / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : "";

  return (
    <div className="tuula-card" style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{title}</h3>
          {subtitle && (
            <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>{subtitle}</p>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", maxHeight: height, display: "block", overflow: "visible" }}
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padTop + innerH - t * innerH;
          return (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--border-subtle)"
              strokeDasharray={t === 0 ? undefined : "4 4"}
              strokeWidth="1"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke={accentColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((p, i) => (
          <g key={`${p.label}-${i}`}>
            <circle
              cx={p.x}
              cy={p.y}
              r="5.5"
              fill="var(--bg-surface)"
              stroke={p.color || accentColor}
              strokeWidth="3"
            >
              <title>{`${p.label}: ${formatValue(p.value)}`}</title>
            </circle>
            <text
              x={p.x}
              y={Math.max(12, p.y - 11)}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill="var(--text-primary)"
            >
              {p.hint || formatValue(p.value)}
            </text>
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="var(--text-secondary)"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

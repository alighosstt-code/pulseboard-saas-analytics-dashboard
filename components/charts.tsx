"use client";

import { useId, useMemo, useState } from "react";
import type { ChannelSlice, SeriesPoint } from "@/lib/types";
import { formatCompact, formatCurrency, formatInteger } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Sparkline                                                           */
/* ------------------------------------------------------------------ */

export function Sparkline({
  values,
  stroke = "var(--accent)",
  label,
}: {
  values: number[];
  stroke?: string;
  label: string;
}) {
  const w = 120;
  const h = 36;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (w - 4) + 2;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
    >
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Revenue area chart with hover / keyboard focus tooltip              */
/* ------------------------------------------------------------------ */

const CW = 760;
const CH = 300;
const PAD = { top: 18, right: 16, bottom: 34, left: 58 };

export function RevenueChart({ points }: { points: SeriesPoint[] }) {
  const gradientId = useId();
  const [active, setActive] = useState<number | null>(null);

  const { line, area, coords, ticks } = useMemo(() => {
    const values = points.map((p) => p.revenue);
    const max = Math.max(...values) * 1.12;
    const min = Math.min(...values) * 0.82;
    const innerW = CW - PAD.left - PAD.right;
    const innerH = CH - PAD.top - PAD.bottom;
    const coords = points.map((p, i) => ({
      x: PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW),
      y: PAD.top + innerH - ((p.revenue - min) / (max - min)) * innerH,
    }));
    const line = coords
      .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(" ");
    const area = `${line} L${coords[coords.length - 1].x.toFixed(1)},${CH - PAD.bottom} L${coords[0].x.toFixed(1)},${CH - PAD.bottom} Z`;
    const ticks = Array.from({ length: 4 }, (_, i) => {
      const value = min + ((max - min) / 3) * i;
      const y = PAD.top + innerH - (i / 3) * innerH;
      return { value, y };
    });
    return { line, area, coords, ticks };
  }, [points]);

  const activePoint = active !== null ? points[active] : null;
  const activeCoord = active !== null ? coords[active] : null;

  return (
    <div className="chart-wrap">
      <svg
        className="revenue-chart"
        viewBox={`0 0 ${CW} ${CH}`}
        role="img"
        aria-label={`Revenue trend across ${points.length} periods, from ${formatCurrency(points[0].revenue)} to ${formatCurrency(points[points.length - 1].revenue)}.`}
        onMouseLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={PAD.left}
              x2={CW - PAD.right}
              y1={tick.y}
              y2={tick.y}
              className="chart-grid"
            />
            <text x={PAD.left - 10} y={tick.y + 4} textAnchor="end" className="chart-axis">
              ${formatCompact(tick.value)}
            </text>
          </g>
        ))}

        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />

        {activeCoord && (
          <line
            x1={activeCoord.x}
            x2={activeCoord.x}
            y1={PAD.top}
            y2={CH - PAD.bottom}
            className="chart-crosshair"
          />
        )}

        {coords.map((coord, i) => (
          <g key={points[i].label}>
            <circle
              cx={coord.x}
              cy={coord.y}
              r={active === i ? 5.5 : 3.4}
              className={active === i ? "chart-dot chart-dot-active" : "chart-dot"}
            />
            <circle
              cx={coord.x}
              cy={coord.y}
              r="16"
              fill="transparent"
              tabIndex={0}
              role="button"
              aria-label={`${points[i].label}: revenue ${formatCurrency(points[i].revenue)}, ${formatInteger(points[i].activeUsers)} active users, ${formatInteger(points[i].conversions)} conversions`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="chart-hit"
            />
            {(points.length <= 7 || i % 2 === 0 || i === points.length - 1) && (
              <text x={coord.x} y={CH - 10} textAnchor="middle" className="chart-axis">
                {points[i].label}
              </text>
            )}
          </g>
        ))}
      </svg>

      {activePoint && activeCoord && (
        <div
          className="chart-tooltip"
          style={{
            left: `${(activeCoord.x / CW) * 100}%`,
            top: `${(activeCoord.y / CH) * 100}%`,
          }}
          role="status"
        >
          <strong>{activePoint.label}</strong>
          <span>Revenue {formatCurrency(activePoint.revenue)}</span>
          <span>{formatInteger(activePoint.activeUsers)} active users</span>
          <span>{formatInteger(activePoint.conversions)} conversions</span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Activity bars (conversions per period)                              */
/* ------------------------------------------------------------------ */

export function ActivityBars({ points }: { points: SeriesPoint[] }) {
  const max = Math.max(...points.map((p) => p.conversions));
  return (
    <div
      className="bars"
      role="img"
      aria-label={`Conversions per period, peaking at ${formatInteger(max)}.`}
    >
      {points.map((point) => (
        <div className="bar-col" key={point.label}>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ height: `${Math.max(8, (point.conversions / max) * 100)}%` }}
              title={`${point.label}: ${formatInteger(point.conversions)} conversions`}
            />
          </div>
          <span className="bar-label">{point.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Channel donut                                                       */
/* ------------------------------------------------------------------ */

export function ChannelDonut({ channels }: { channels: ChannelSlice[] }) {
  const r = 62;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const segments = channels.map((channel) => {
    const length = (channel.share / 100) * circumference;
    const segment = { ...channel, length, offset };
    offset += length;
    return segment;
  });

  return (
    <div className="donut-layout">
      <svg
        className="donut"
        viewBox="0 0 160 160"
        role="img"
        aria-label={`Acquisition channels: ${channels
          .map((c) => `${c.name} ${c.share}%`)
          .join(", ")}.`}
      >
        <circle cx="80" cy="80" r={r} className="donut-track" />
        {segments.map((segment) => (
          <circle
            key={segment.name}
            cx="80"
            cy="80"
            r={r}
            fill="none"
            stroke={segment.color}
            strokeWidth="17"
            strokeDasharray={`${Math.max(0, segment.length - 2.5)} ${circumference}`}
            strokeDashoffset={-segment.offset}
            transform="rotate(-90 80 80)"
            strokeLinecap="round"
          />
        ))}
        <text x="80" y="76" textAnchor="middle" className="donut-center-value">
          {channels[0].share}%
        </text>
        <text x="80" y="96" textAnchor="middle" className="donut-center-label">
          top channel
        </text>
      </svg>
      <ul className="donut-legend">
        {channels.map((channel) => (
          <li key={channel.name}>
            <span className="legend-dot" style={{ background: channel.color }} aria-hidden="true" />
            <span className="legend-name">{channel.name}</span>
            <span className="legend-share">{channel.share}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

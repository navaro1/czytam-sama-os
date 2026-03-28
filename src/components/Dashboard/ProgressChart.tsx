import { Text } from '@mantine/core';
import type { ProgressPoint } from '@/engine/dashboard';
import { DASHBOARD } from '@/data/messages';

interface ProgressChartProps {
  readonly points: readonly ProgressPoint[];
}

const CHART_WIDTH = 600;
const CHART_HEIGHT = 200;
const PADDING = { top: 20, right: 20, bottom: 40, left: 50 };

const INNER_WIDTH = CHART_WIDTH - PADDING.left - PADDING.right;
const INNER_HEIGHT = CHART_HEIGHT - PADDING.top - PADDING.bottom;

const LINE_COLOR = '#5C6BC0';
const FILL_COLOR = 'rgba(92, 107, 192, 0.15)';

export function ProgressChart({ points }: ProgressChartProps): React.JSX.Element {
  if (points.length === 0) {
    return <Text c="dimmed" ta="center">{DASHBOARD.progressChartEmpty}</Text>;
  }

  const maxCards = Math.max(...points.map((p) => p.cumulativeCards), 1);
  const yMax = Math.ceil(maxCards * 1.1);

  const xStep = points.length > 1 ? INNER_WIDTH / (points.length - 1) : 0;

  const coords = points.map((p, i) => ({
    x: PADDING.left + (points.length > 1 ? i * xStep : INNER_WIDTH / 2),
    y: PADDING.top + INNER_HEIGHT - (p.cumulativeCards / yMax) * INNER_HEIGHT,
  }));

  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');

  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];

  const areaPoints = firstCoord && lastCoord
    ? `${linePoints} ${lastCoord.x},${PADDING.top + INNER_HEIGHT} ${firstCoord.x},${PADDING.top + INNER_HEIGHT}`
    : linePoints;

  // Y-axis tick marks (0, 25%, 50%, 75%, 100%)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
    value: Math.round(yMax * frac),
    y: PADDING.top + INNER_HEIGHT - frac * INNER_HEIGHT,
  }));

  // X-axis labels (show first, middle, last)
  const xLabels: Array<{ label: string; x: number }> = [];
  if (points.length === 1 && coords[0]) {
    xLabels.push({ label: points[0]?.date ?? '', x: coords[0].x });
  } else if (points.length >= 2) {
    const first = points[0];
    const last = points[points.length - 1];
    const firstC = coords[0];
    const lastC = coords[coords.length - 1];
    if (first && firstC) xLabels.push({ label: first.date, x: firstC.x });
    if (points.length >= 3) {
      const midIdx = Math.floor(points.length / 2);
      const mid = points[midIdx];
      const midC = coords[midIdx];
      if (mid && midC) xLabels.push({ label: mid.date, x: midC.x });
    }
    if (last && lastC) xLabels.push({ label: last.date, x: lastC.x });
  }

  return (
    <svg
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      width="100%"
      role="img"
      aria-label={DASHBOARD.progressChartLabel}
      style={{ maxWidth: CHART_WIDTH }}
    >
      {/* Grid lines */}
      {yTicks.map((tick) => (
        <line
          key={tick.value}
          x1={PADDING.left}
          y1={tick.y}
          x2={PADDING.left + INNER_WIDTH}
          y2={tick.y}
          stroke="#e0e0e0"
          strokeWidth={1}
        />
      ))}

      {/* Area fill */}
      <polygon points={areaPoints} fill={FILL_COLOR} />

      {/* Line */}
      <polyline
        points={linePoints}
        fill="none"
        stroke={LINE_COLOR}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Data points */}
      {coords.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r={3} fill={LINE_COLOR} />
      ))}

      {/* Y-axis labels */}
      {yTicks.map((tick) => (
        <text
          key={tick.value}
          x={PADDING.left - 8}
          y={tick.y + 4}
          textAnchor="end"
          fontSize={11}
          fill="#9E9E9E"
        >
          {tick.value}
        </text>
      ))}

      {/* X-axis labels */}
      {xLabels.map((xl, i) => (
        <text
          key={i}
          x={xl.x}
          y={PADDING.top + INNER_HEIGHT + 20}
          textAnchor="middle"
          fontSize={11}
          fill="#9E9E9E"
        >
          {xl.label}
        </text>
      ))}
    </svg>
  );
}

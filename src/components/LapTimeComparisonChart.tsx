import React, { useState, useMemo } from 'react';
import { Car, UnitSystem } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
  ReferenceLine,
  LabelList
} from 'recharts';
import { Timer, Trophy, TrendingDown, Clock, ArrowUpDown } from 'lucide-react';
import { calculatePowerToWeight } from '../utils/calculations';

interface LapTimeComparisonChartProps {
  cars: Car[];
  unitSystem?: UnitSystem;
}

interface LapDatum {
  id: string;
  slotNumber: number;
  name: string;
  shortName: string;
  make: string;
  model: string;
  year: number;
  lapTime: string;
  lapTimeSeconds: number;
  gapSeconds: number;
  gapDisplayValue: number;
  gapLabel: string;
  isLeader: boolean;
  rank: number;
  hp: number;
  weight: number;
  pwDisplay: string;
  color: string;
}

const parseLapTimeToSeconds = (lapTime?: string): number => {
  if (!lapTime) return 0;
  const trimmed = lapTime.trim();
  const match = trimmed.match(/^(\d+):(\d+(?:\.\d+)?)$/);
  if (!match) return 0;
  return Number((Number(match[1]) * 60 + Number(match[2])).toFixed(2));
};

const formatSecondsToLap = (totalSec: number): string => {
  if (!totalSec || Number.isNaN(totalSec) || totalSec <= 0) return '--:--.--';
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(2);
  return `${mins}:${Number(secs) < 10 ? '0' : ''}${secs}`;
};

// Distinct non-red palette for non-leader vehicles so the fastest vehicle stands out in crimson red
const NON_LEADER_COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#8b5cf6', // Violet
  '#f59e0b'  // Amber
];

export const LapTimeComparisonChart: React.FC<LapTimeComparisonChartProps> = ({
  cars,
  unitSystem = 'metric' as UnitSystem
}) => {
  const [metricMode, setMetricMode] = useState<'duration' | 'gap'>('duration');
  const [sortOrder, setSortOrder] = useState<'fastest' | 'slot'>('fastest');

  const { chartData, missingCount, leader, slowest, maxGap, avgSeconds } = useMemo(() => {
    const validPairs = (cars || [])
      .map((car, index) => {
        const seconds =
          car && typeof car.lapTimeSeconds === 'number' && car.lapTimeSeconds > 0
            ? car.lapTimeSeconds
            : parseLapTimeToSeconds(car?.lapTime);
        return { car, index, seconds };
      })
      .filter((item) => item.car && item.seconds > 0);

    const missing = (cars?.length || 0) - validPairs.length;

    if (validPairs.length === 0) {
      return {
        chartData: [] as LapDatum[],
        missingCount: missing,
        leader: null,
        slowest: null,
        maxGap: 0,
        avgSeconds: 0
      };
    }

    const minSeconds = Math.min(...validPairs.map((v) => v.seconds));
    const maxSeconds = Math.max(...validPairs.map((v) => v.seconds));
    const avg = Number(
      (validPairs.reduce((sum, v) => sum + v.seconds, 0) / validPairs.length).toFixed(2)
    );

    // Compute rank map by fastest lap time
    const sortedBySpeed = [...validPairs].sort((a, b) => a.seconds - b.seconds);
    const rankMap = new Map<string, number>();
    sortedBySpeed.forEach((item, rankIdx) => {
      rankMap.set(`${item.car.id}-${item.index}`, rankIdx + 1);
    });

    let nonLeaderIdx = 0;
    const baseData: LapDatum[] = validPairs.map(({ car, index, seconds }) => {
      const gapSeconds = Math.max(0, Number((seconds - minSeconds).toFixed(2)));
      const isLeader = gapSeconds === 0;
      const rank = rankMap.get(`${car.id}-${index}`) || 1;
      const color = isLeader
        ? '#dc2626'
        : NON_LEADER_COLORS[nonLeaderIdx++ % NON_LEADER_COLORS.length];

      const pw = calculatePowerToWeight(car, unitSystem);
      const fullName = `${car.make} ${car.model}`;
      const shortName =
        car.model.length > 18 ? `${car.model.slice(0, 16)}…` : car.model;

      // Give the P1 leader a tiny baseline sliver in gap mode so its position stays anchored
      const maxSpread = Math.max(1, maxSeconds - minSeconds);
      const gapDisplayValue = isLeader ? Number((maxSpread * 0.035).toFixed(3)) : gapSeconds;

      return {
        id: `${car.id}-${index}`,
        slotNumber: index + 1,
        name: fullName,
        shortName,
        make: car.make,
        model: car.model,
        year: car.year,
        lapTime: car.lapTime && car.lapTime.includes(':') ? car.lapTime : formatSecondsToLap(seconds),
        lapTimeSeconds: seconds,
        gapSeconds,
        gapDisplayValue,
        gapLabel: isLeader ? 'P1 · 0.00s' : `+${gapSeconds.toFixed(2)}s`,
        isLeader,
        rank,
        hp: car.hp,
        weight: car.weight,
        pwDisplay: `${pw.hpPerTon} ${pw.unitLabel}`,
        color
      };
    });

    const ordered =
      sortOrder === 'fastest'
        ? [...baseData].sort((a, b) => a.lapTimeSeconds - b.lapTimeSeconds)
        : baseData;

    const fastestItem = [...baseData].sort((a, b) => a.lapTimeSeconds - b.lapTimeSeconds)[0];
    const slowestItem = [...baseData].sort((a, b) => b.lapTimeSeconds - a.lapTimeSeconds)[0];

    return {
      chartData: ordered,
      missingCount: missing,
      leader: fastestItem,
      slowest: slowestItem,
      maxGap: Number((slowestItem.lapTimeSeconds - fastestItem.lapTimeSeconds).toFixed(2)),
      avgSeconds: avg
    };
  }, [cars, unitSystem, sortOrder]);

  if (!cars || cars.length === 0) {
    return null;
  }

  if (chartData.length === 0) {
    return (
      <section
        id="lap-time-comparison-chart-container"
        aria-label="Lap Time Comparison Chart"
        className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <Timer className="w-4 h-4 text-red-600 dark:text-red-400" />
          <h3 className="font-bold text-base text-zinc-900 dark:text-white uppercase tracking-wide font-condensed">
            Nürburgring Lap Time Comparison
          </h3>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
          None of the currently selected vehicles have recorded benchmark lap times. Select a performance vehicle or load a featured matchup to view the lap time chart.
        </p>
      </section>
    );
  }

  // Calculate crisp Y-axis domain for duration mode so differences are visually readable
  const minLap = Math.min(...chartData.map((d) => d.lapTimeSeconds));
  const maxLap = Math.max(...chartData.map((d) => d.lapTimeSeconds));
  const spread = Math.max(8, maxLap - minLap);
  const pad = Math.max(5, Math.ceil(spread * 0.25));
  const domainMin = Math.max(0, Math.floor(minLap - pad));
  const domainMax = Math.ceil(maxLap + pad);

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: LapDatum }> }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;

    return (
      <div className="bg-zinc-950/95 text-white p-3.5 rounded-xl shadow-xl border border-zinc-800 text-xs backdrop-blur-md min-w-[220px]">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-2 mb-2.5">
          <span className="font-bold text-sm font-condensed uppercase tracking-wide text-white">
            {d.year} {d.name}
          </span>
          <span className="font-mono text-[11px] font-bold text-amber-400 shrink-0">
            P{d.rank}
          </span>
        </div>

        <div className="space-y-1.5 font-mono tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-400 font-sans">Lap Time</span>
            <span className="font-bold text-white text-sm">{d.lapTime}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-[11px]">
            <span className="text-zinc-400 font-sans">Total Seconds</span>
            <span className="text-zinc-300">{d.lapTimeSeconds.toFixed(2)}s</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-[11px]">
            <span className="text-zinc-400 font-sans">Delta to P1</span>
            <span className={d.isLeader ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
              {d.isLeader ? '0.00s (Fastest)' : `+${d.gapSeconds.toFixed(2)}s`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-[11px] pt-1.5 border-t border-zinc-800">
            <span className="text-zinc-400 font-sans">Power-to-Weight</span>
            <span className="text-zinc-300">{d.pwDisplay}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="lap-time-comparison-chart-container"
      aria-label="Benchmark Lap Time Bar Chart"
      className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 shadow-xs transition-colors"
    >
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-zinc-100 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
            <h3 className="font-bold text-base text-zinc-900 dark:text-white uppercase tracking-wide font-condensed">
              Lap Time Comparison
            </h3>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Nürburgring Nordschleife benchmark durations · Shorter bars indicate faster track pace
            {missingCount > 0 && ` · ${missingCount} selected vehicle(s) without recorded lap time`}
          </p>
        </div>

        {/* Chart Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">
            <button
              id="lap-time-view-duration-btn"
              type="button"
              onClick={() => setMetricMode('duration')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                metricMode === 'duration'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Lap Time</span>
            </button>
            <button
              id="lap-time-view-gap-btn"
              type="button"
              onClick={() => setMetricMode('gap')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                metricMode === 'gap'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Gap to P1</span>
            </button>
          </div>

          {chartData.length > 1 && (
            <button
              id="lap-time-sort-toggle-btn"
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'fastest' ? 'slot' : 'fastest'))}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
              title="Toggle bar order between fastest first and comparison slot order"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>{sortOrder === 'fastest' ? 'Fastest First' : 'Slot Order'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Recharts Bar Chart */}
      <div className="w-full h-72 sm:h-80 pt-5 select-none">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 28, right: 24, left: 8, bottom: 12 }}
            barCategoryGap="24%"
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--chart-grid)"
            />

            <XAxis
              dataKey="shortName"
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-grid)' }}
              tick={{ fill: 'var(--chart-tick)', fontSize: 12, fontWeight: 600 }}
              interval={0}
              dy={8}
            />

            <YAxis
              tickLine={false}
              axisLine={false}
              width={66}
              tick={{ fill: 'var(--chart-tick)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              domain={
                metricMode === 'duration'
                  ? [domainMin, domainMax]
                  : [0, (dataMax: number) => Math.max(2, Math.ceil(dataMax * 1.2))]
              }
              tickFormatter={(val: number) =>
                metricMode === 'duration' ? formatSecondsToLap(val) : `+${val.toFixed(0)}s`
              }
            />

            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'var(--chart-cursor)' }}
            />

            {/* Sub-7-minute benchmark reference line */}
            {metricMode === 'duration' && domainMin < 420 && domainMax > 420 && (
              <ReferenceLine
                y={420}
                stroke="#dc2626"
                strokeDasharray="4 4"
                strokeWidth={1.25}
                label={{
                  value: '7:00.00 Barrier',
                  position: 'insideTopRight',
                  fill: '#dc2626',
                  fontSize: 11,
                  fontWeight: 600
                }}
              />
            )}

            {/* Average grid pace reference line */}
            {metricMode === 'duration' && chartData.length >= 2 && avgSeconds > domainMin && avgSeconds < domainMax && (
              <ReferenceLine
                y={avgSeconds}
                stroke="var(--chart-tick)"
                strokeDasharray="3 3"
                strokeWidth={1}
                label={{
                  value: `Avg ${formatSecondsToLap(avgSeconds)}`,
                  position: 'insideBottomRight',
                  fill: 'var(--chart-tick)',
                  fontSize: 10,
                  fontWeight: 600
                }}
              />
            )}

            <Bar
              dataKey={metricMode === 'duration' ? 'lapTimeSeconds' : 'gapDisplayValue'}
              radius={[8, 8, 0, 0]}
              maxBarSize={68}
              animationDuration={450}
            >
              {chartData.map((entry) => (
                <Cell
                  key={`cell-${entry.id}`}
                  fill={entry.color}
                  fillOpacity={metricMode === 'gap' && entry.isLeader ? 0.35 : 0.92}
                />
              ))}

              <LabelList
                dataKey={metricMode === 'duration' ? 'lapTime' : 'gapLabel'}
                position="top"
                offset={8}
                fill="var(--chart-label)"
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: 'JetBrains Mono, monospace'
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Compact Timing Summary Strip */}
      {leader && slowest && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 mt-3 border-t border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              <Trophy className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span>Fastest Lap (P1)</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                {leader.make} {leader.model}
              </span>
              <span className="font-mono tabular-nums text-sm font-bold text-red-600 dark:text-red-400 shrink-0">
                {leader.lapTime}
              </span>
            </div>
          </div>

          <div className="sm:border-l sm:border-zinc-100 sm:dark:border-zinc-800 sm:pl-4">
            <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Field Spread (P1 to P{chartData.length})
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono tabular-nums font-bold text-sm text-zinc-900 dark:text-white">
                {maxGap === 0 ? '0.00s' : `+${maxGap.toFixed(2)}s`}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {chartData.length === 1
                  ? 'Add another vehicle to compare delta'
                  : maxGap === 0
                  ? 'Identical pace'
                  : `ahead of ${slowest.model}`}
              </span>
            </div>
          </div>

          <div className="sm:border-l sm:border-zinc-100 sm:dark:border-zinc-800 sm:pl-4">
            <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Average Pace
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono tabular-nums font-bold text-sm text-zinc-900 dark:text-white">
                {formatSecondsToLap(avgSeconds)}
              </span>
              <span className="font-mono tabular-nums text-xs text-zinc-500 dark:text-zinc-400">
                ({avgSeconds.toFixed(2)}s)
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

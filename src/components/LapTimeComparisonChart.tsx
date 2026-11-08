import React, { useState, useMemo } from 'react';
import { Car } from '../types';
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
import { Timer, Trophy, TrendingDown, Clock, Sparkles, Flag, Gauge } from 'lucide-react';

interface LapTimeComparisonChartProps {
  cars: Car[];
}

export const LapTimeComparisonChart: React.FC<LapTimeComparisonChartProps> = ({ cars }) => {
  const [viewMode, setViewMode] = useState<'duration' | 'gap'>('duration');

  // Format seconds into MM:SS.ms string
  const formatSecondsToLap = (totalSec: number): string => {
    if (!totalSec || isNaN(totalSec)) return '--:--.--';
    const mins = Math.floor(totalSec / 60);
    const secs = (totalSec % 60).toFixed(2);
    return `${mins}:${Number(secs) < 10 ? '0' : ''}${secs}`;
  };

  // Process data for the chart
  const chartData = useMemo(() => {
    if (!cars || cars.length === 0) return [];

    // Filter valid cars with lap time
    const valid = cars.filter(c => c && c.lapTimeSeconds > 0);
    if (valid.length === 0) return [];

    // Find the fastest car (minimum seconds)
    const minSeconds = Math.min(...valid.map(c => c.lapTimeSeconds));

    return valid.map((car, index) => {
      const gapSeconds = Math.max(0, Number((car.lapTimeSeconds - minSeconds).toFixed(2)));
      const isLeader = gapSeconds === 0;

      return {
        id: car.id,
        slotNumber: index + 1,
        name: `${car.make} ${car.model}`,
        shortName: car.model.length > 16 ? `${car.model.slice(0, 14)}...` : car.model,
        make: car.make,
        model: car.model,
        year: car.year,
        lapTime: car.lapTime,
        lapTimeSeconds: car.lapTimeSeconds,
        gapSeconds,
        isLeader,
        hp: car.hp,
        weight: car.weight,
        pwrRatio: Number((car.hp / car.weight).toFixed(3)),
        imageUrl: car.imageUrl
      };
    });
  }, [cars]);

  if (chartData.length === 0) {
    return null;
  }

  // Sort leader first for quick stats
  const sorted = [...chartData].sort((a, b) => a.lapTimeSeconds - b.lapTimeSeconds);
  const leader = sorted[0];
  const slowest = sorted[sorted.length - 1];
  const maxGap = Number((slowest.lapTimeSeconds - leader.lapTimeSeconds).toFixed(2));
  const avgSeconds = Number((chartData.reduce((acc, c) => acc + c.lapTimeSeconds, 0) / chartData.length).toFixed(2));

  // Determine Y-axis domain for duration mode
  const minVal = Math.floor(Math.min(...chartData.map(d => d.lapTimeSeconds)) - 10);
  const maxVal = Math.ceil(Math.max(...chartData.map(d => d.lapTimeSeconds)) + 10);

  // Palette for cars: Leader gets vibrant racing amber/gold, others get high-contrast track colors
  const barColors = [
    '#ef4444', // Red-500
    '#3b82f6', // Blue-500
    '#10b981', // Emerald-500
    '#8b5cf6', // Purple-500
  ];

  // Custom Tooltip component
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      return (
        <div className="bg-zinc-950/95 text-white p-3.5 rounded-xl shadow-2xl border border-zinc-800 text-xs backdrop-blur-md min-w-[220px] animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2 mb-2.5">
            <div className="font-black text-sm font-condensed uppercase tracking-wide flex items-center gap-1.5">
              <span>{d.year} {d.name}</span>
            </div>
            {d.isLeader && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                <Trophy className="w-3 h-3 text-amber-400" />
                Leader
              </span>
            )}
          </div>

          <div className="space-y-1.5 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 font-sans">Lap Duration:</span>
              <span className="font-bold text-amber-400 text-sm">{d.lapTime}</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-400 font-sans">Raw Seconds:</span>
              <span className="text-zinc-300">{d.lapTimeSeconds}s</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-400 font-sans">Gap to Leader:</span>
              <span className={d.isLeader ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {d.isLeader ? '0.00s (Fastest)' : `+${d.gapSeconds}s`}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-zinc-800 text-zinc-400">
              <span className="font-sans">Power-to-Weight:</span>
              <span className="text-zinc-300">{d.pwrRatio} hp/lb</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div id="lap-time-comparison-chart-container" className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 shadow-sm transition-colors">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-red-600/10 text-red-600 dark:text-red-400 border border-red-500/20">
              <Timer className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-base text-zinc-900 dark:text-white uppercase tracking-wider font-condensed flex items-center gap-2">
              <span>Benchmark Lap Time Duration Comparison</span>
              <span className="text-[10px] font-semibold tracking-normal normal-case px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 font-sans hidden md:inline">
                Nürburgring Nordschleife Benchmark
              </span>
            </h3>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Visual duration analysis of official track times. Shorter bars represent faster lap times and superior track pace.
          </p>
        </div>

        {/* View Mode Toggle Button Group */}
        <div className="flex items-center p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 self-start sm:self-auto text-xs font-semibold">
          <button
            id="lap-time-view-duration-btn"
            onClick={() => setViewMode('duration')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'duration'
                ? 'bg-red-600 text-white shadow-xs font-bold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Lap Duration (MM:SS)</span>
          </button>
          <button
            id="lap-time-view-gap-btn"
            onClick={() => setViewMode('gap')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'gap'
                ? 'bg-red-600 text-white shadow-xs font-bold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            <span>Gap to Leader (Δ Sec)</span>
          </button>
        </div>
      </div>

      {/* Recharts Bar Chart */}
      <div className="w-full h-72 sm:h-80 select-none">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 25, right: 20, left: 10, bottom: 25 }}
            barCategoryGap="25%"
          >
            <CartesianGrid 
              strokeDasharray="3 3" 
              vertical={false} 
              stroke="currentColor" 
              className="text-zinc-200 dark:text-zinc-800" 
            />
            
            <XAxis
              dataKey="shortName"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'currentColor', fontSize: 12, fontWeight: 600 }}
              className="text-zinc-700 dark:text-zinc-300 font-sans"
              interval={0}
            />

            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'currentColor', fontSize: 11 }}
              className="text-zinc-500 dark:text-zinc-400 font-mono"
              domain={viewMode === 'duration' ? [minVal, maxVal] : [0, 'dataMax + 2']}
              tickFormatter={(val: number) => {
                if (viewMode === 'duration') {
                  return formatSecondsToLap(val);
                }
                return `+${val}s`;
              }}
            />

            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(239, 68, 68, 0.06)' }} />

            {/* Reference line for 7:00.00 sub-seven minute barrier */}
            {viewMode === 'duration' && minVal < 420 && maxVal > 420 && (
              <ReferenceLine
                y={420}
                stroke="#ef4444"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: "Sub-7 Min Barrier (7:00.00)",
                  position: "insideTopRight",
                  fill: "#ef4444",
                  fontSize: 10,
                  fontWeight: 700
                }}
              />
            )}

            <Bar
              dataKey={viewMode === 'duration' ? 'lapTimeSeconds' : 'gapSeconds'}
              radius={[8, 8, 0, 0]}
              maxBarSize={64}
              animationDuration={800}
            >
              {chartData.map((entry, idx) => (
                <Cell
                  key={`cell-${entry.id}`}
                  fill={entry.isLeader ? '#ef4444' : barColors[idx % barColors.length]}
                  className="transition-all hover:opacity-90"
                />
              ))}

              <LabelList
                dataKey={viewMode === 'duration' ? 'lapTime' : (entry: any) => entry.isLeader ? 'LEADER (0.00s)' : `+${entry.gapSeconds}s`}
                position="top"
                fill="currentColor"
                className="text-zinc-900 dark:text-zinc-100 text-[11px] font-mono font-bold"
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Quick Benchmark Performance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 mt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs">
        {/* Fastest Vehicle */}
        <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-400 font-bold uppercase text-[10px]">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>Fastest Track Pace</span>
            </div>
            <div className="font-bold text-zinc-900 dark:text-white mt-0.5 text-sm">
              {leader.make} {leader.model}
            </div>
            <div className="text-zinc-500 dark:text-zinc-400 text-[11px] font-mono">
              Benchmark Time: <span className="font-bold text-amber-600 dark:text-amber-400">{leader.lapTime}</span>
            </div>
          </div>
          <div className="text-right">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-black">
              P1 Track
            </span>
          </div>
        </div>

        {/* Lap Time Spread */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 font-bold uppercase text-[10px]">
              <Flag className="w-3.5 h-3.5 text-red-500" />
              <span>Field Lap Spread (P1 to P{chartData.length})</span>
            </div>
            <div className="font-bold text-zinc-900 dark:text-white mt-0.5 text-sm font-mono">
              Δ {maxGap.toFixed(2)} seconds
            </div>
            <div className="text-zinc-500 dark:text-zinc-400 text-[11px]">
              {maxGap === 0 ? 'Vehicles tied on pace' : `${slowest.model} is +${maxGap}s behind`}
            </div>
          </div>
        </div>

        {/* Average Lap Pace */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 font-bold uppercase text-[10px]">
              <Gauge className="w-3.5 h-3.5 text-blue-500" />
              <span>Average Grid Pace</span>
            </div>
            <div className="font-bold text-zinc-900 dark:text-white mt-0.5 text-sm font-mono">
              {formatSecondsToLap(avgSeconds)}
            </div>
            <div className="text-zinc-500 dark:text-zinc-400 text-[11px] font-mono">
              {avgSeconds}s aggregate average
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

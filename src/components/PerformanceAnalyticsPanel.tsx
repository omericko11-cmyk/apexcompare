import React, { useState, useMemo } from 'react';
import { Car, UnitSystem } from '../types';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { Timer, Radar as RadarIcon, Activity } from 'lucide-react';
import { LapTimeComparisonChart } from './LapTimeComparisonChart';
import {
  formatPower,
  formatPrice,
  formatDownforce,
  calculatePowerToWeight
} from '../utils/calculations';

interface PerformanceAnalyticsPanelProps {
  cars: Car[];
  unitSystem: UnitSystem;
}

const SERIES_COLORS = [
  '#dc2626', // Racing Red
  '#2563eb', // Cobalt Blue
  '#10b981', // Emerald
  '#8b5cf6'  // Violet
];

interface EngineProfile {
  redline: number;
  peakHpRpm: number;
  peakTqRpm: number;
  isElectric: boolean;
  isTurbo: boolean;
  isSupercharged: boolean;
}

function inferEngineProfile(car: Car): EngineProfile {
  const eng = `${car.engine} ${car.category} ${car.model}`.toLowerCase();
  const isElectric =
    car.category === 'Electric/EV' ||
    eng.includes('electric') ||
    eng.includes('tri-motor') ||
    eng.includes('dual-motor') ||
    eng.includes('plaid') ||
    eng.includes('taycan');
  const isSupercharged = eng.includes('supercharged') || eng.includes('demon') || eng.includes('gt500');
  const isTurbo = eng.includes('turbo') || eng.includes('tt') || eng.includes('biturbo');

  if (isElectric) {
    return {
      redline: 9000,
      peakHpRpm: 7200,
      peakTqRpm: 1500,
      isElectric: true,
      isTurbo: false,
      isSupercharged: false
    };
  }

  // High-revving naturally aspirated icons (GT3 RS, Z06, Carrera GT, LFA, F1, etc.)
  if (!isTurbo && !isSupercharged) {
    const isHighRev =
      eng.includes('gt3') ||
      eng.includes('z06') ||
      eng.includes('lfa') ||
      eng.includes('carrera gt') ||
      eng.includes('458') ||
      eng.includes('v10') ||
      eng.includes('v12') ||
      eng.includes('gt4 rs');
    const redline = isHighRev ? 9000 : 7500;
    return {
      redline,
      peakHpRpm: Math.round(redline * 0.92),
      peakTqRpm: Math.round(redline * 0.72),
      isElectric: false,
      isTurbo: false,
      isSupercharged: false
    };
  }

  if (isSupercharged) {
    return {
      redline: 7000,
      peakHpRpm: 6400,
      peakTqRpm: 4200,
      isElectric: false,
      isTurbo: false,
      isSupercharged: true
    };
  }

  // Twin-turbo / turbocharged engines
  return {
    redline: 7500,
    peakHpRpm: 6600,
    peakTqRpm: 3800,
    isElectric: false,
    isTurbo: true,
    isSupercharged: false
  };
}

/**
 * Generates physically consistent simulated dyno HP & Torque points across RPM.
 * For ICE engines, HP = (Torque * RPM) / 5252 is respected while hitting peak HP and peak Torque.
 */
function buildCarDynoCurve(car: Car, rpmPoints: number[]) {
  const profile = inferEngineProfile(car);

  // Raw shape factors (0..1)
  const rawTorque = rpmPoints.map((rpm) => {
    if (rpm > profile.redline + 250) return null;
    if (profile.isElectric) {
      // Instant flat torque up to ~5000 RPM, then tapers proportionally so HP stays flat near peak
      if (rpm <= 4800) return 1.0;
      const taper = 4800 / rpm;
      return Math.max(0.42, taper);
    }

    if (profile.isTurbo) {
      // Spool ramp from 1500 -> 3000, broad plateau 3000 -> 5500, gentle taper to redline
      if (rpm < 2200) return 0.56 + ((rpm - 1500) / 700) * 0.28;
      if (rpm < 3400) return 0.84 + ((rpm - 2200) / 1200) * 0.16;
      if (rpm <= 5400) return 1.0 - ((rpm - 3400) / 2000) * 0.05;
      const drop = (rpm - 5400) / Math.max(1000, profile.redline - 5400);
      return Math.max(0.68, 0.95 - drop * 0.24);
    }

    if (profile.isSupercharged) {
      // Immediate low-end grunt, flat plateau, slight top-end rolloff
      if (rpm < 2500) return 0.82 + ((rpm - 1500) / 1000) * 0.14;
      if (rpm <= 5200) return 0.96 + Math.sin(((rpm - 2500) / 2700) * Math.PI) * 0.04;
      const drop = (rpm - 5200) / Math.max(1000, profile.redline - 5200);
      return Math.max(0.75, 0.96 - drop * 0.18);
    }

    // Naturally Aspirated: builds smoothly toward mid-high RPM peak
    const dist = Math.abs(rpm - profile.peakTqRpm) / profile.redline;
    const bell = Math.exp(-Math.pow(dist * 1.9, 2));
    const lowEndFloor = 0.62 + 0.38 * bell;
    return Math.min(1.0, lowEndFloor);
  });

  // Scale torque to car.torque, then compute HP = Tq * RPM / 5252 and smoothly normalize peak HP
  const torqueValues = rawTorque.map((f) => (f === null ? null : f * car.torque));
  const unscaledHp = torqueValues.map((tq, i) =>
    tq === null ? null : (tq * rpmPoints[i]) / 5252
  );
  const maxRawHp = Math.max(...unscaledHp.filter((v): v is number => v !== null), 1);
  const hpScale = car.hp / maxRawHp;

  return rpmPoints.map((rpm, i) => {
    const tq = torqueValues[i];
    const hpRaw = unscaledHp[i];
    if (tq === null || hpRaw === null) {
      return { rpm, hp: null, torque: null };
    }
    // Blend scaling so 5252 crossover stays accurate for realistic ratios
    const hpVal = Math.round(hpRaw * hpScale);
    const tqVal = Math.round(tq);
    return { rpm, hp: hpVal, torque: tqVal };
  });
}

interface DynoCurveChartProps {
  cars: Car[];
  unitSystem: UnitSystem;
  compact?: boolean;
  title?: string;
  subtitle?: string;
}

export const DynoCurveChart: React.FC<DynoCurveChartProps> = ({
  cars,
  unitSystem,
  compact = false,
  title = 'Simulated Dyno Power & Torque Curves',
  subtitle = 'Modeled across RPM based on each powertrain’s aspiration and redline profile'
}) => {
  const [dynoMetric, setDynoMetric] = useState<'hp' | 'torque' | 'both'>(
    cars.length <= 2 ? 'both' : 'hp'
  );

  const { dynoRows, seriesMeta } = useMemo(() => {
    const maxRedline = Math.max(...cars.map((c) => inferEngineProfile(c).redline), 7500);
    const rpmPoints: number[] = [];
    for (let r = 1500; r <= maxRedline; r += 500) {
      rpmPoints.push(r);
    }

    const curves = cars.map((car, idx) => ({
      car,
      key: `car_${idx}`,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
      points: buildCarDynoCurve(car, rpmPoints)
    }));

    const rows = rpmPoints.map((rpm, pointIdx) => {
      const row: Record<string, number | null | string> = {
        rpm,
        rpmLabel: `${(rpm / 1000).toFixed(1)}k`
      };
      curves.forEach((c) => {
        const pt = c.points[pointIdx];
        if (pt.hp !== null && pt.torque !== null) {
          row[`${c.key}_hp`] =
            unitSystem === 'metric' ? Math.round(pt.hp * 0.7457) : pt.hp;
          row[`${c.key}_tq`] =
            unitSystem === 'metric' ? Math.round(pt.torque * 1.3558) : pt.torque;
        } else {
          row[`${c.key}_hp`] = null;
          row[`${c.key}_tq`] = null;
        }
      });
      return row;
    });

    return {
      dynoRows: rows,
      seriesMeta: curves.map((c) => ({
        key: c.key,
        name: `${c.car.make} ${c.car.model}`,
        shortLabel: c.car.badge === 'Custom Tuned Build' ? `${c.car.model} (Tuned)` : c.car.model,
        color: c.color,
        peakHp: unitSystem === 'metric' ? Math.round(c.car.hp * 0.7457) : c.car.hp,
        peakTq: unitSystem === 'metric' ? Math.round(c.car.torque * 1.3558) : c.car.torque
      }))
    };
  }, [cars, unitSystem]);

  const powerUnit = unitSystem === 'metric' ? 'kW' : 'HP';
  const torqueUnit = unitSystem === 'metric' ? 'Nm' : 'lb-ft';

  const DynoTooltip = ({
    active,
    payload,
    label
  }: {
    active?: boolean;
    payload?: Array<{ dataKey: string; value: number; color: string }>;
    label?: number;
  }) => {
    if (!active || !payload || !payload.length) return null;
    return (
      <div className="bg-zinc-950/95 text-white p-3.5 rounded-xl shadow-xl border border-zinc-800 text-xs backdrop-blur-md min-w-[220px]">
        <div className="font-mono font-bold text-amber-400 border-b border-zinc-800 pb-1.5 mb-2">
          {Number(label).toLocaleString()} RPM
        </div>
        <div className="space-y-1.5 font-mono tabular-nums">
          {seriesMeta.map((s) => {
            const hpEntry = payload.find((p) => p.dataKey === `${s.key}_hp`);
            const tqEntry = payload.find((p) => p.dataKey === `${s.key}_tq`);
            if (!hpEntry && !tqEntry) return null;
            return (
              <div key={s.key} className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-sans font-semibold text-zinc-200">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate">{s.shortLabel}</span>
                </div>
                <div className="pl-3.5 flex items-center gap-3 text-[11px]">
                  {hpEntry && (
                    <span className="text-white font-bold">
                      {hpEntry.value} {powerUnit}
                    </span>
                  )}
                  {tqEntry && (
                    <span className="text-zinc-400">
                      {tqEntry.value} {torqueUnit}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-wide font-condensed">
            {title}
          </h4>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setDynoMetric('hp')}
            className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              dynoMetric === 'hp'
                ? 'bg-red-600 text-white shadow-2xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Power ({powerUnit})
          </button>
          <button
            type="button"
            onClick={() => setDynoMetric('torque')}
            className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              dynoMetric === 'torque'
                ? 'bg-red-600 text-white shadow-2xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Torque ({torqueUnit})
          </button>
          <button
            type="button"
            onClick={() => setDynoMetric('both')}
            className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              dynoMetric === 'both'
                ? 'bg-red-600 text-white shadow-2xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            Both
          </button>
        </div>
      </div>

      {/* Legend strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
        {seriesMeta.map((s) => (
          <div key={s.key} className="inline-flex items-center gap-2">
            <span
              className="w-3 h-0.5 rounded-full shrink-0"
              style={{ backgroundColor: s.color }}
            />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              {s.shortLabel}
            </span>
            <span className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
              {s.peakHp} {powerUnit} / {s.peakTq} {torqueUnit}
            </span>
          </div>
        ))}
        {dynoMetric === 'both' && (
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500 ml-auto">
            Solid = {powerUnit} · Dashed = {torqueUnit}
          </span>
        )}
      </div>

      <div className={`w-full ${compact ? 'h-60' : 'h-72 sm:h-80'} select-none`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dynoRows} margin={{ top: 12, right: 20, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
            <XAxis
              dataKey="rpm"
              tickFormatter={(val: number) => `${(val / 1000).toFixed(1)}k`}
              tick={{ fill: 'var(--chart-tick)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-grid)' }}
            />
            <YAxis
              tick={{ fill: 'var(--chart-tick)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip content={<DynoTooltip />} />
            {unitSystem === 'imperial' && dynoMetric === 'both' && (
              <ReferenceLine
                x={5252}
                stroke="var(--chart-tick)"
                strokeDasharray="3 3"
                strokeOpacity={0.5}
              />
            )}
            {seriesMeta.map((s) => (
              <React.Fragment key={s.key}>
                {(dynoMetric === 'hp' || dynoMetric === 'both') && (
                  <Line
                    type="monotone"
                    dataKey={`${s.key}_hp`}
                    name={`${s.shortLabel} ${powerUnit}`}
                    stroke={s.color}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    connectNulls={false}
                  />
                )}
                {(dynoMetric === 'torque' || dynoMetric === 'both') && (
                  <Line
                    type="monotone"
                    dataKey={`${s.key}_tq`}
                    name={`${s.shortLabel} ${torqueUnit}`}
                    stroke={s.color}
                    strokeWidth={dynoMetric === 'both' ? 2 : 2.5}
                    strokeDasharray={dynoMetric === 'both' ? '5 4' : undefined}
                    strokeOpacity={dynoMetric === 'both' ? 0.72 : 1}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    connectNulls={false}
                  />
                )}
              </React.Fragment>
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const PerformanceAnalyticsPanel: React.FC<PerformanceAnalyticsPanelProps> = ({
  cars,
  unitSystem
}) => {
  const [activeChart, setActiveChart] = useState<'lap' | 'radar' | 'dyno'>('lap');

  // Build 6-axis normalized 0-100 radar data across selected cars
  const radarData = useMemo(() => {
    if (!cars || cars.length === 0) return [];

    const maxHp = Math.max(1000, ...cars.map((c) => c.hp));
    const maxPw = Math.max(0.32, ...cars.map((c) => c.hp / Math.max(1500, c.weight)));
    const maxDf = Math.max(1900, ...cars.map((c) => c.downforce || 0));

    const clamp = (n: number) => Math.max(12, Math.min(100, Math.round(n)));

    const axes = [
      {
        metric: 'Power',
        score: (c: Car) => clamp((c.hp / maxHp) * 100),
        raw: (c: Car) => formatPower(c.hp, unitSystem)
      },
      {
        metric: 'Agility',
        score: (c: Car) => clamp(((c.hp / Math.max(1500, c.weight)) / maxPw) * 100),
        raw: (c: Car) => {
          const pw = calculatePowerToWeight(c, unitSystem);
          return `${pw.hpPerTon} ${pw.unitLabel}`;
        }
      },
      {
        metric: '0–60 Sprint',
        score: (c: Car) => clamp(((5.5 - Math.min(5.2, c.acceleration060)) / 3.6) * 100),
        raw: (c: Car) => `${c.acceleration060}s`
      },
      {
        metric: 'Aero Grip',
        score: (c: Car) =>
          c.downforce > 0 ? clamp((c.downforce / maxDf) * 100) : 18,
        raw: (c: Car) => {
          const df = formatDownforce(c.downforce, unitSystem, c.downforceSpeedMph);
          return `${df.value} ${df.label}`;
        }
      },
      {
        metric: 'Track Pace',
        score: (c: Car) => {
          if (!c.lapTimeSeconds || c.lapTimeSeconds <= 0) return 50;
          // 6:35 (395s) = 100, 8:20 (500s) = 20
          return clamp(((510 - c.lapTimeSeconds) / 115) * 100);
        },
        raw: (c: Car) => c.lapTime || 'N/A'
      },
      {
        metric: 'Value',
        score: (c: Car) => {
          // Logarithmic price value scale: $40k -> ~96, $300k -> ~55, $2M+ -> ~18
          const logP = Math.log10(Math.max(30000, c.price));
          return clamp(((6.6 - logP) / 2.1) * 100);
        },
        raw: (c: Car) => formatPrice(c.price)
      }
    ];

    return axes.map((axis) => {
      const point: Record<string, string | number> = { metric: axis.metric };
      cars.forEach((car, idx) => {
        point[`car_${idx}`] = axis.score(car);
        point[`car_${idx}_raw`] = axis.raw(car);
      });
      return point;
    });
  }, [cars, unitSystem]);

  if (!cars || cars.length === 0) return null;

  const RadarTooltip = ({
    active,
    payload,
    label
  }: {
    active?: boolean;
    payload?: Array<{ dataKey: string; value: number; color: string; payload: Record<string, string | number> }>;
    label?: string;
  }) => {
    if (!active || !payload || !payload.length) return null;
    const row = payload[0].payload;
    return (
      <div className="bg-zinc-950/95 text-white p-3.5 rounded-xl shadow-xl border border-zinc-800 text-xs backdrop-blur-md min-w-[220px]">
        <div className="font-bold font-condensed uppercase tracking-wide text-amber-400 border-b border-zinc-800 pb-1.5 mb-2">
          {label}
        </div>
        <div className="space-y-1.5">
          {cars.map((car, idx) => {
            const score = row[`car_${idx}`];
            const raw = row[`car_${idx}_raw`];
            return (
              <div key={`${car.id}-${idx}`} className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-zinc-200 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                  />
                  <span className="truncate">{car.model}</span>
                </span>
                <span className="font-mono tabular-nums text-white font-bold shrink-0">
                  {raw} <span className="text-zinc-400 font-normal">({score})</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section
      id="performance-analytics-suite"
      aria-label="Visual Performance Analytics"
      className="space-y-4"
    >
      {/* Unified Chart Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h3 className="font-black italic text-base text-zinc-900 dark:text-white uppercase tracking-wider font-condensed">
            Performance Analytics
          </h3>
        </div>

        <div className="flex p-1 bg-white/95 dark:bg-zinc-900/95 rounded-xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs text-xs font-bold">
          <button
            id="analytics-tab-lap"
            type="button"
            onClick={() => setActiveChart('lap')}
            className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              activeChart === 'lap'
                ? 'bg-linear-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/25'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Lap Times</span>
          </button>

          <button
            id="analytics-tab-radar"
            type="button"
            onClick={() => setActiveChart('radar')}
            className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              activeChart === 'radar'
                ? 'bg-linear-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/25'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <RadarIcon className="w-3.5 h-3.5" />
            <span>Radar Profile</span>
          </button>

          <button
            id="analytics-tab-dyno"
            type="button"
            onClick={() => setActiveChart('dyno')}
            className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              activeChart === 'dyno'
                ? 'bg-linear-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/25'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Dyno Curves</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Lap Time Bar Chart */}
      {activeChart === 'lap' && (
        <LapTimeComparisonChart cars={cars} unitSystem={unitSystem} />
      )}

      {/* Tab 2: Multi-Metric Radar Chart */}
      {activeChart === 'radar' && (
        <div
          id="radar-comparison-chart-container"
          className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors"
        >
          <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-transparent" />
          <div className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <h4 className="font-black italic text-base text-zinc-900 dark:text-white uppercase tracking-wide font-condensed">
                  Multi-Metric Capability Radar
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Normalized 0–100 profile across Power, Agility, 0–60 Sprint, Aero Grip, Track Pace, and Value
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                {cars.map((car, idx) => (
                  <span key={`${car.id}-${idx}`} className="inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-200">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                    />
                    <span>{car.make} {car.model}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="w-full h-80 sm:h-96 pt-3 select-none">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                  <PolarGrid stroke="var(--chart-grid)" />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: 'var(--chart-label)', fontSize: 12, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: 'var(--chart-tick)', fontSize: 10 }}
                    tickCount={5}
                  />
                  <Tooltip content={<RadarTooltip />} />
                  {cars.map((car, idx) => (
                    <Radar
                      key={`${car.id}-${idx}`}
                      name={`${car.make} ${car.model}`}
                      dataKey={`car_${idx}`}
                      stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                      fill={SERIES_COLORS[idx % SERIES_COLORS.length]}
                      fillOpacity={0.18}
                      strokeWidth={2.25}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Simulated Dyno HP & Torque Curves */}
      {activeChart === 'dyno' && (
        <div
          id="dyno-comparison-chart-container"
          className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors"
        >
          <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-transparent" />
          <div className="p-5 sm:p-6">
            <DynoCurveChart cars={cars} unitSystem={unitSystem} />
          </div>
        </div>
      )}
    </section>
  );
};

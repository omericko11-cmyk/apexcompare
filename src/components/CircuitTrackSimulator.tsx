import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Car, UnitSystem } from '../types';
import {
  CIRCUITS,
  WEATHER_OPTIONS,
  TIRE_OPTIONS,
  CircuitId,
  WeatherCondition,
  TireCompound,
  simulateCircuitStandings,
  formatCircuitLapTime,
  formatSectorTime
} from '../utils/circuitSimulation';
import {
  Flag,
  Play,
  RotateCcw,
  Trophy,
  CloudRain,
  Sun,
  CloudDrizzle,
  Disc,
  Gauge,
  Compass,
  Timer
} from 'lucide-react';

interface CircuitTrackSimulatorProps {
  cars: Car[];
  unitSystem: UnitSystem;
}

const CAR_MARKER_COLORS = ['#ef4444', '#f59e0b', '#38bdf8', '#10b981'];

export const CircuitTrackSimulator: React.FC<CircuitTrackSimulatorProps> = ({
  cars,
  unitSystem
}) => {
  const [circuitId, setCircuitId] = useState<CircuitId>('nurburgring');
  const [weather, setWeather] = useState<WeatherCondition>('dry');
  const [tire, setTire] = useState<TireCompound>('semislick');
  const [simSpeed, setSimSpeed] = useState<number>(8);
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const [pathLength, setPathLength] = useState<number>(0);

  const isMetric = unitSystem === 'metric';
  const circuit = useMemo(
    () => CIRCUITS.find((c) => c.id === circuitId) || CIRCUITS[0],
    [circuitId]
  );

  const standings = useMemo(
    () => simulateCircuitStandings(cars, circuitId, weather, tire),
    [cars, circuitId, weather, tire]
  );

  const slowestLap = useMemo(
    () => Math.max(...standings.map((s) => s.totalLapSec), 1),
    [standings]
  );

  // Measure SVG path length whenever circuit switches
  useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength());
    }
  }, [circuitId]);

  // Reset cleanly when inputs change
  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setStatus('idle');
    setElapsedSec(0);
    lastFrameRef.current = null;
  }, [circuitId, weather, tire, cars]);

  // Cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleStart = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setElapsedSec(0);
    setStatus('running');
    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const prev = lastFrameRef.current ?? now;
      lastFrameRef.current = now;
      const dt = Math.min(0.1, (now - prev) / 1000);

      setElapsedSec((current) => {
        const next = current + dt * simSpeed;
        if (next >= slowestLap) {
          setStatus('finished');
          return slowestLap;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    if (status === 'finished' && rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, [status]);

  const handleReset = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setStatus('idle');
    setElapsedSec(0);
    lastFrameRef.current = null;
  };

  // Compute car marker coordinates along SVG circuit path
  const getMarkerPosition = (progress: number): { x: number; y: number } => {
    if (!pathRef.current || pathLength <= 0) {
      return { x: 60, y: 145 };
    }
    const pt = pathRef.current.getPointAtLength(Math.min(0.999, Math.max(0, progress)) * pathLength);
    return { x: pt.x, y: pt.y };
  };

  // Determine sector progress (0..1) and active sector (1|2|3)
  const getCarLiveState = (result: (typeof standings)[number]) => {
    const [s1, s2, s3] = result.sectorTimes;
    const t = Math.min(elapsedSec, result.totalLapSec);
    const finished = status === 'finished' || (status === 'running' && elapsedSec >= result.totalLapSec);

    let activeSector: 1 | 2 | 3 = 1;
    let progress = 0;
    if (t <= s1) {
      activeSector = 1;
      progress = (t / Math.max(0.01, s1)) * circuit.sectorMarkers[0];
    } else if (t <= s1 + s2) {
      activeSector = 2;
      const frac = (t - s1) / Math.max(0.01, s2);
      progress =
        circuit.sectorMarkers[0] + frac * (circuit.sectorMarkers[1] - circuit.sectorMarkers[0]);
    } else {
      activeSector = 3;
      const frac = (t - s1 - s2) / Math.max(0.01, s3);
      progress = circuit.sectorMarkers[1] + frac * (1 - circuit.sectorMarkers[1]);
    }

    if (status === 'idle') progress = 0;
    if (finished) progress = 1;

    return {
      progress,
      activeSector,
      finished,
      liveClock: finished ? result.totalLapSec : t
    };
  };

  // Compute fastest sector times for purple-sector highlighting
  const bestS1 = Math.min(...standings.map((s) => s.sectorTimes[0]));
  const bestS2 = Math.min(...standings.map((s) => s.sectorTimes[1]));
  const bestS3 = Math.min(...standings.map((s) => s.sectorTimes[2]));

  return (
    <div id="circuit-track-simulator" className="p-5 sm:p-6 space-y-6">
      {/* Circuit, Weather & Tire Configuration Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Circuit Picker */}
        <div className="lg:col-span-6 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              Select Circuit
            </span>
            <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
              {isMetric ? `${circuit.lengthKm} km` : `${circuit.lengthMiles} mi`} · {circuit.turns} turns
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {CIRCUITS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCircuitId(c.id)}
                className={`px-2.5 py-2 rounded-lg text-left transition-all cursor-pointer border ${
                  circuitId === c.id
                    ? 'bg-red-600 text-white border-red-500 shadow-xs'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-red-400'
                }`}
              >
                <div className="text-xs font-bold leading-tight truncate">{c.shortName}</div>
                <div
                  className={`text-[10px] font-mono mt-0.5 ${
                    circuitId === c.id ? 'text-red-100' : 'text-zinc-400'
                  }`}
                >
                  {c.country}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Weather Selector */}
        <div className="lg:col-span-3 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1.5">
            {weather === 'dry' ? (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            ) : weather === 'damp' ? (
              <CloudDrizzle className="w-3.5 h-3.5 text-sky-400" />
            ) : (
              <CloudRain className="w-3.5 h-3.5 text-blue-500" />
            )}
            Track Weather
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {WEATHER_OPTIONS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWeather(w.id)}
                className={`px-2 py-2 rounded-lg text-center text-xs font-bold transition-all cursor-pointer border ${
                  weather === w.id
                    ? w.id === 'wet'
                      ? 'bg-blue-600 text-white border-blue-500'
                      : w.id === 'damp'
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-amber-500 text-zinc-950 border-amber-400'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                }`}
                title={w.description}
              >
                {w.id === 'dry' ? 'Dry' : w.id === 'damp' ? 'Damp' : 'Wet'}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1.5 line-clamp-1">
            {WEATHER_OPTIONS.find((w) => w.id === weather)?.description}
          </p>
        </div>

        {/* Tire Compound Selector */}
        <div className="lg:col-span-3 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1.5">
            <Disc className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
            Tire Compound
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {TIRE_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTire(t.id)}
                className={`px-2 py-2 rounded-lg text-center text-xs font-bold transition-all cursor-pointer border ${
                  tire === t.id
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 border-zinc-900 dark:border-white'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                }`}
                title={t.description}
              >
                {t.id === 'street' ? '300TW' : t.id === 'semislick' ? 'Cup 2 R' : 'Slick'}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1.5 line-clamp-1">
            {TIRE_OPTIONS.find((t) => t.id === tire)?.description}
          </p>
        </div>
      </div>

      {/* Live Track Map + Telemetry Control Arena */}
      <div className="bg-zinc-950 rounded-2xl border-2 border-zinc-800 p-4 sm:p-5 text-white space-y-5 shadow-2xl">
        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 uppercase">
              <span
                className={`w-2 h-2 rounded-full ${
                  status === 'running'
                    ? 'bg-emerald-400 animate-ping'
                    : status === 'finished'
                    ? 'bg-amber-400'
                    : 'bg-zinc-600'
                }`}
              />
              <span>{circuit.name}</span>
              <span>·</span>
              <span className="text-amber-400 font-bold">
                {WEATHER_OPTIONS.find((w) => w.id === weather)?.trackTemp}
              </span>
            </div>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-3xl font-black font-mono tabular-nums text-amber-400">
                {formatCircuitLapTime(elapsedSec)}
              </span>
              <span className="text-xs text-zinc-400 hidden sm:inline">{circuit.character}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-zinc-900 p-0.5 rounded-xl border border-zinc-700 text-xs font-bold text-zinc-400">
              {[4, 8, 16].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSimSpeed(spd)}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    simSpeed === spd ? 'bg-red-600 text-white' : 'hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={status === 'idle'}
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-white font-bold text-xs uppercase rounded-xl border border-zinc-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              id="start-circuit-attack-btn"
              type="button"
              onClick={handleStart}
              disabled={status === 'running'}
              className="px-5 py-2 bg-linear-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 disabled:opacity-40 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-red-600/25 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{status === 'finished' ? 'Re-Run Lap' : 'Start Hot Lap'}</span>
            </button>
          </div>
        </div>

        {/* Visual Circuit Map + Sector Live Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Interactive SVG Circuit Map */}
          <div className="lg:col-span-5 relative bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 overflow-hidden">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400 mb-1">
              <span>Live GPS Track Map</span>
              <span>S1 · S2 · S3</span>
            </div>
            <svg viewBox="0 0 420 190" className="w-full h-44 sm:h-48">
              <defs>
                <filter id="apexGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Asphalt Outer Curb */}
              <path
                d={circuit.svgPath}
                fill="none"
                stroke="#27272a"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Main Racing Line */}
              <path
                ref={pathRef}
                d={circuit.svgPath}
                fill="none"
                stroke={weather === 'wet' ? '#38bdf8' : weather === 'damp' ? '#94a3b8' : '#71717a'}
                strokeWidth="4"
                strokeDasharray={weather === 'wet' ? '6 4' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Start/Finish Line Marker */}
              {(() => {
                const startPt = getMarkerPosition(0);
                return (
                  <g>
                    <circle cx={startPt.x} cy={startPt.y} r="7" fill="#ffffff" opacity="0.18" />
                    <circle cx={startPt.x} cy={startPt.y} r="3.5" fill="#ffffff" />
                  </g>
                );
              })()}

              {/* Live Car GPS Dots */}
              {standings.map((entry, idx) => {
                const live = getCarLiveState(entry);
                const pos = getMarkerPosition(live.progress);
                const color = CAR_MARKER_COLORS[idx % CAR_MARKER_COLORS.length];
                return (
                  <g key={entry.car.id} filter="url(#apexGlow)">
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r="7.5"
                      fill={color}
                      stroke="#09090b"
                      strokeWidth="2"
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 3}
                      textAnchor="middle"
                      fontSize="7.5"
                      fontWeight="900"
                      fill="#ffffff"
                      fontFamily="monospace"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="flex flex-wrap gap-2 mt-1 pt-2 border-t border-zinc-800/80">
              {standings.map((entry, idx) => (
                <div key={entry.car.id} className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-300">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: CAR_MARKER_COLORS[idx % CAR_MARKER_COLORS.length] }}
                  />
                  <span className="truncate max-w-[115px]">{entry.car.model}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Sector-by-Sector Progress Lanes */}
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono uppercase text-zinc-400 px-1">
              <span>S1 · {circuit.sectorNames[0]}</span>
              <span className="text-center">S2 · {circuit.sectorNames[1]}</span>
              <span className="text-right">S3 · {circuit.sectorNames[2]}</span>
            </div>

            {standings.map((entry, idx) => {
              const live = getCarLiveState(entry);
              const color = CAR_MARKER_COLORS[idx % CAR_MARKER_COLORS.length];
              const isLeader = idx === 0;
              const pct = Math.round(live.progress * 100);
              const speedDisplay = isMetric
                ? `${Math.round(entry.topSpeedMph * 1.60934)} km/h`
                : `${entry.topSpeedMph} mph`;

              return (
                <div
                  key={entry.car.id}
                  className={`p-3 rounded-xl border transition-all ${
                    isLeader && status === 'finished'
                      ? 'bg-red-950/30 border-amber-500/70'
                      : 'bg-zinc-900/90 border-zinc-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-5 h-5 rounded-md font-mono font-black text-[10px] flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: color }}
                      >
                        P{idx + 1}
                      </span>
                      <span className="font-bold text-xs sm:text-sm text-white truncate">
                        {entry.car.year} {entry.car.make} {entry.car.model}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400 hidden sm:inline">
                        {entry.car.drivetrain} · {entry.peakCornerG}G
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                      <span className="text-zinc-400 hidden sm:inline">V-Max {speedDisplay}</span>
                      <span className="font-black text-amber-400">
                        {status === 'idle'
                          ? entry.formattedLap
                          : formatCircuitLapTime(live.liveClock)}
                      </span>
                      {idx > 0 && (
                        <span className="text-[11px] text-red-400 font-bold">
                          +{entry.deltaFromLeader.toFixed(2)}s
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3-Sector Progress Bar */}
                  <div className="relative h-3 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                    {/* Sector dividers */}
                    <div
                      className="absolute top-0 bottom-0 w-px bg-zinc-700 z-10"
                      style={{ left: `${circuit.sectorMarkers[0] * 100}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-px bg-zinc-700 z-10"
                      style={{ left: `${circuit.sectorMarkers[1] * 100}%` }}
                    />
                    <div
                      className="h-full rounded-full transition-all duration-75"
                      style={{
                        width: `${status === 'idle' ? 0 : pct}%`,
                        backgroundColor: color
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 mt-1.5">
                    <span>{entry.conditionNote}</span>
                    <span className="text-zinc-300">
                      {live.finished ? 'CHEQUERED FLAG' : status === 'idle' ? 'READY ON GRID' : `SECTOR ${live.activeSector}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Official Circuit Timing & Sector Splits Board */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-wider font-condensed flex items-center gap-2">
            <Timer className="w-4 h-4 text-red-600 dark:text-red-400" />
            Official Circuit Sector Splits &amp; Telemetry Leaderboard
          </h3>
          {standings[0] && (
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
              P1 Pole: {standings[0].car.make} {standings[0].car.model} ({standings[0].formattedLap})
            </span>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950">
          <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] uppercase text-zinc-500 dark:text-zinc-400">
                <th className="py-2.5 px-3 font-bold">Pos</th>
                <th className="py-2.5 px-3 font-sans font-bold">Vehicle</th>
                <th className="py-2.5 px-3 font-bold">S1</th>
                <th className="py-2.5 px-3 font-bold">S2</th>
                <th className="py-2.5 px-3 font-bold">S3</th>
                <th className="py-2.5 px-3 font-bold">Avg Speed</th>
                <th className="py-2.5 px-3 font-bold">Corner G</th>
                <th className="py-2.5 px-3 font-bold text-right">Lap Time</th>
                <th className="py-2.5 px-3 font-bold text-right">Gap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
              {standings.map((row, idx) => {
                const avgSpeedDisplay = isMetric
                  ? `${Math.round(row.avgSpeedMph * 1.60934)} km/h`
                  : `${row.avgSpeedMph} mph`;
                return (
                  <tr
                    key={row.car.id}
                    className={
                      idx === 0
                        ? 'bg-amber-50/60 dark:bg-amber-950/20'
                        : 'hover:bg-white dark:hover:bg-zinc-900/60'
                    }
                  >
                    <td className="py-2.5 px-3 font-black text-zinc-900 dark:text-white">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <Trophy className="w-3.5 h-3.5" />
                          P1
                        </span>
                      ) : (
                        `P${idx + 1}`
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-sans font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                      {row.car.year} {row.car.make} {row.car.model}
                      <span className="ml-2 text-[10px] font-mono text-zinc-500">
                        {row.car.drivetrain}
                      </span>
                    </td>
                    <td
                      className={`py-2.5 px-3 ${
                        row.sectorTimes[0] === bestS1
                          ? 'text-purple-600 dark:text-purple-400 font-black'
                          : 'text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {formatSectorTime(row.sectorTimes[0])}
                    </td>
                    <td
                      className={`py-2.5 px-3 ${
                        row.sectorTimes[1] === bestS2
                          ? 'text-purple-600 dark:text-purple-400 font-black'
                          : 'text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {formatSectorTime(row.sectorTimes[1])}
                    </td>
                    <td
                      className={`py-2.5 px-3 ${
                        row.sectorTimes[2] === bestS3
                          ? 'text-purple-600 dark:text-purple-400 font-black'
                          : 'text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {formatSectorTime(row.sectorTimes[2])}
                    </td>
                    <td className="py-2.5 px-3 text-zinc-700 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1">
                        <Gauge className="w-3 h-3 text-zinc-400" />
                        {avgSpeedDisplay}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-700 dark:text-zinc-300 font-bold">
                      {row.peakCornerG.toFixed(2)}G
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-zinc-900 dark:text-white">
                      {row.formattedLap}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-red-600 dark:text-red-400">
                      {idx === 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400">LEADER</span>
                      ) : (
                        `+${row.deltaFromLeader.toFixed(2)}s`
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          <Flag className="w-3.5 h-3.5 text-purple-500" />
          <span>Purple sector times denote fastest split across active vehicles.</span>
        </div>
      </div>
    </div>
  );
};

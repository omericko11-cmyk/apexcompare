import React, { useState, useMemo } from 'react';
import { Car } from '../types';
import {
  calculateOwnershipCosts,
  getOwnershipWinners
} from '../utils/ownershipCosts';
import {
  calculateCarFinanceAndDepreciation,
  FinanceParams
} from '../utils/financeAndDepreciation';
import { formatPrice } from '../utils/calculations';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import {
  Wrench,
  DollarSign,
  Flame,
  Trophy,
  Calendar,
  Flag,
  TrendingDown,
  TrendingUp,
  Landmark,
  Percent
} from 'lucide-react';

interface OwnershipCostPanelProps {
  cars: Car[];
}

const LINE_COLORS = ['#ef4444', '#f59e0b', '#38bdf8', '#10b981'];

export const OwnershipCostPanel: React.FC<OwnershipCostPanelProps> = ({ cars }) => {
  const [activeMode, setActiveMode] = useState<'upkeep' | 'finance'>('upkeep');
  const [trackDaysPerYear, setTrackDaysPerYear] = useState<number>(2);
  const [financeParams, setFinanceParams] = useState<FinanceParams>({
    downPaymentPct: 20,
    aprPct: 6.5,
    termMonths: 60
  });

  const costBreakdowns = useMemo(
    () =>
      cars.map((car) => ({
        car,
        costs: calculateOwnershipCosts(car, trackDaysPerYear)
      })),
    [cars, trackDaysPerYear]
  );

  const winners = useMemo(
    () => getOwnershipWinners(cars, trackDaysPerYear),
    [cars, trackDaysPerYear]
  );

  const financeBreakdowns = useMemo(
    () =>
      cars.map((car) =>
        calculateCarFinanceAndDepreciation(car, financeParams, trackDaysPerYear)
      ),
    [cars, financeParams, trackDaysPerYear]
  );

  const chartData = useMemo(
    () =>
      costBreakdowns.map(({ car, costs }) => ({
        name:
          `${car.make} ${car.model}`.length > 20
            ? `${car.model}`
            : `${car.make} ${car.model}`,
        fullName: `${car.year} ${car.make} ${car.model}`,
        routineService: costs.annualRoutineService,
        tiresAndBrakes: costs.annualTiresAndBrakes,
        repairReserve: costs.annualRepairReserve,
        trackDays: costs.annualTrackDaysTotal,
        total: costs.totalAnnualRunningCost
      })),
    [costBreakdowns]
  );

  const depreciationLineData = useMemo(() => {
    return [0, 1, 2, 3, 4, 5].map((yr) => {
      const point: Record<string, string | number> = {
        year: yr === 0 ? 'Today' : `Yr ${yr}`
      };
      financeBreakdowns.forEach((fb) => {
        point[fb.car.id] = fb.yearlyValues[yr];
      });
      return point;
    });
  }, [financeBreakdowns]);

  if (cars.length === 0) return null;

  const bestValueEntry = costBreakdowns.find(
    (entry) => entry.car.id === winners.bestCostPerHpId
  );
  const lowestMaintEntry = costBreakdowns.find(
    (entry) => entry.car.id === winners.lowestYearlyMaintenanceId
  );

  const bestRetentionEntry = [...financeBreakdowns].sort(
    (a, b) => b.fiveYearRetentionPct - a.fiveYearRetentionPct
  )[0];
  const lowestNetCostEntry = [...financeBreakdowns].sort(
    (a, b) => a.trueFiveYearNetCost - b.trueFiveYearNetCost
  )[0];

  return (
    <section
      id="ownership-cost-analyzer"
      aria-label="Ownership Economics: Yearly Maintenance, Depreciation, and Monthly Financing"
      className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors"
    >
      <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-emerald-500" />
      {/* Header & Mode Segmented Control */}
      <div className="p-5 sm:p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/90 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {activeMode === 'upkeep' ? (
              <Wrench className="w-4 h-4 text-red-600 dark:text-red-400" />
            ) : (
              <Landmark className="w-4 h-4 text-red-600 dark:text-red-400" />
            )}
            <h3 className="font-black italic text-base sm:text-lg text-zinc-900 dark:text-white uppercase font-condensed tracking-wide">
              {activeMode === 'upkeep'
                ? 'Yearly Maintenance, $/HP & Track-Day Running Costs'
                : '5-Year Depreciation & Monthly Payment Breakdown'}
            </h3>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {activeMode === 'upkeep'
              ? 'Based on market average vehicle values — annual upkeep (routine service, street tires & brakes, repair reserve) plus circuit consumables.'
              : 'Model amortized monthly loan payments, 5-year market value retention curves, and true net ownership cost.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sub-Tab Toggle */}
          <div className="flex p-1 bg-zinc-200/70 dark:bg-zinc-800 rounded-xl border border-zinc-300/70 dark:border-zinc-700 text-xs font-bold">
            <button
              id="ownership-tab-upkeep"
              type="button"
              onClick={() => setActiveMode('upkeep')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeMode === 'upkeep'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span>Yearly Upkeep &amp; Track</span>
            </button>
            <button
              id="ownership-tab-finance"
              type="button"
              onClick={() => setActiveMode('finance')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeMode === 'finance'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>5-Yr Depreciation &amp; Financing</span>
            </button>
          </div>

          {activeMode === 'upkeep' && (
            <div className="flex items-center gap-2.5 bg-white dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3.5 py-2 shrink-0">
              <Flag className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <label
                htmlFor="track-days-slider"
                className="text-xs font-bold text-zinc-700 dark:text-zinc-200 whitespace-nowrap"
              >
                Track Days/Yr:
              </label>
              <span className="font-mono text-sm font-black text-red-600 dark:text-red-400 min-w-[1.5rem] text-right tabular-nums">
                {trackDaysPerYear}
              </span>
              <input
                id="track-days-slider"
                type="range"
                min={0}
                max={12}
                step={1}
                value={trackDaysPerYear}
                onChange={(e) => setTrackDaysPerYear(Number(e.target.value))}
                className="w-24 sm:w-28 accent-red-600 cursor-pointer"
              />
            </div>
          )}
        </div>
      </div>

      {activeMode === 'upkeep' ? (
        <div className="p-5 sm:p-6 space-y-6">
          {/* Highlight Callout Strip */}
          {costBreakdowns.length >= 2 && bestValueEntry && lowestMaintEntry && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                      Best Value Per Horsepower
                    </span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-white truncate block">
                      {bestValueEntry.car.year} {bestValueEntry.car.make} {bestValueEntry.car.model}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-base font-black text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                  {formatPrice(bestValueEntry.costs.costPerHp)}/HP
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TrendingDown className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 block">
                      Lowest Yearly Street Maintenance
                    </span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-white truncate block">
                      {lowestMaintEntry.car.year} {lowestMaintEntry.car.make} {lowestMaintEntry.car.model}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-base font-black text-blue-700 dark:text-blue-400 shrink-0 tabular-nums">
                  {formatPrice(lowestMaintEntry.costs.yearlyMaintenanceTotal)}/yr
                </span>
              </div>
            </div>
          )}

          {/* Stacked Recharts Annual Ownership & Maintenance Chart */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 font-condensed">
                Annual Running Cost Breakdown (USD / Year)
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                Includes {trackDaysPerYear} track {trackDaysPerYear === 1 ? 'day' : 'days'}/yr
              </span>
            </div>

            <div className="w-full h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 8, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.25} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={{ stroke: '#52525b', strokeOpacity: 0.4 }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`)}
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(220, 38, 38, 0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const row = payload[0].payload;
                      return (
                        <div className="bg-zinc-950 text-white border border-zinc-700 rounded-xl p-3 shadow-xl text-xs space-y-1.5 min-w-[200px]">
                          <div className="font-bold text-white border-b border-zinc-800 pb-1">
                            {row.fullName}
                          </div>
                          <div className="flex justify-between gap-4 font-mono">
                            <span className="text-red-400">Routine Service:</span>
                            <span>{formatPrice(row.routineService)}</span>
                          </div>
                          <div className="flex justify-between gap-4 font-mono">
                            <span className="text-amber-400">Tires &amp; Brakes:</span>
                            <span>{formatPrice(row.tiresAndBrakes)}</span>
                          </div>
                          <div className="flex justify-between gap-4 font-mono">
                            <span className="text-blue-400">Repair Reserve:</span>
                            <span>{formatPrice(row.repairReserve)}</span>
                          </div>
                          {trackDaysPerYear > 0 && (
                            <div className="flex justify-between gap-4 font-mono">
                              <span className="text-emerald-400">
                                Track Days ({trackDaysPerYear}x):
                              </span>
                              <span>{formatPrice(row.trackDays)}</span>
                            </div>
                          )}
                          <div className="flex justify-between gap-4 font-mono font-black text-white pt-1 border-t border-zinc-800">
                            <span>Total / Year:</span>
                            <span>{formatPrice(row.total)}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="routineService" name="Routine Service" stackId="a" fill="#dc2626" />
                  <Bar dataKey="tiresAndBrakes" name="Tires & Brakes" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="repairReserve" name="Repair Reserve" stackId="a" fill="#3b82f6" />
                  {trackDaysPerYear > 0 && (
                    <Bar
                      dataKey="trackDays"
                      name={`Track Days (${trackDaysPerYear}/yr)`}
                      stackId="a"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Per-Vehicle Cost & Yearly Maintenance Cards */}
          <div
            className={`grid gap-4 ${
              costBreakdowns.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : costBreakdowns.length === 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {costBreakdowns.map(({ car, costs }) => {
              const isBestHpValue = winners.bestCostPerHpId === car.id && costBreakdowns.length > 1;
              const isLowestMaint =
                winners.lowestYearlyMaintenanceId === car.id && costBreakdowns.length > 1;

              return (
                <div
                  key={car.id}
                  className="apex-card-lift rounded-xl border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/45 dark:hover:border-red-500/45 hover:shadow-lg hover:shadow-red-600/5 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-zinc-200/80 dark:border-zinc-800">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider block">
                          {car.year} {car.make}
                        </span>
                        <h4 className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                          {car.model}
                        </h4>
                      </div>
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 shrink-0">
                        {costs.maintenanceTier}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        Est. Yearly Maintenance
                      </span>
                      <span
                        className={`font-mono text-lg font-black tabular-nums ${
                          isLowestMaint
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-zinc-900 dark:text-white'
                        }`}
                      >
                        {formatPrice(costs.yearlyMaintenanceTotal)}
                        <span className="text-[11px] font-semibold text-zinc-400">/yr</span>
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs font-mono tabular-nums">
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="font-sans">Routine Service ({costs.powertrainType})</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                          {formatPrice(costs.annualRoutineService)}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="font-sans">Street Tires &amp; Brakes</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                          {formatPrice(costs.annualTiresAndBrakes)}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="font-sans">Repair &amp; Wear Reserve</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                          {formatPrice(costs.annualRepairReserve)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-200/80 dark:border-zinc-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5 text-red-500" />
                        Cost per Horsepower
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          isBestHpValue
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-zinc-900 dark:text-white'
                        }`}
                      >
                        {formatPrice(costs.costPerHp)}/HP
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        Per Track Day
                      </span>
                      <span className="font-mono font-bold text-zinc-900 dark:text-white tabular-nums">
                        {formatPrice(costs.singleTrackDayCost)}/day
                      </span>
                    </div>

                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono flex items-center justify-between pt-1">
                      <span>Tires {formatPrice(costs.trackDayTireWear)}</span>
                      <span>•</span>
                      <span>Brakes {formatPrice(costs.trackDayBrakesWear)}</span>
                      <span>•</span>
                      <span>Fuel/Prep {formatPrice(costs.trackDayFuelAndPrep)}</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-dashed border-zinc-200 dark:border-zinc-800">
                      <span className="text-zinc-500 dark:text-zinc-400 flex items-center gap-1 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                        5-Yr Total ({trackDaysPerYear} track/yr)
                      </span>
                      <span className="font-mono font-black text-red-600 dark:text-red-400 tabular-nums">
                        {formatPrice(costs.fiveYearMaintenance)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* 5-Year Depreciation & Monthly Financing Tab */
        <div className="p-5 sm:p-6 space-y-6">
          {/* Interactive Financing Parameter Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="finance-down-slider" className="font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                  Down Payment
                </label>
                <span className="font-mono font-black text-zinc-900 dark:text-white tabular-nums">
                  {financeParams.downPaymentPct}%
                </span>
              </div>
              <input
                id="finance-down-slider"
                type="range"
                min={0}
                max={60}
                step={5}
                value={financeParams.downPaymentPct}
                onChange={(e) =>
                  setFinanceParams((prev) => ({ ...prev, downPaymentPct: Number(e.target.value) }))
                }
                className="w-full accent-red-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="finance-apr-slider" className="font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-amber-500" />
                  Interest Rate (APR)
                </label>
                <span className="font-mono font-black text-zinc-900 dark:text-white tabular-nums">
                  {financeParams.aprPct.toFixed(1)}%
                </span>
              </div>
              <input
                id="finance-apr-slider"
                type="range"
                min={2.5}
                max={12.0}
                step={0.5}
                value={financeParams.aprPct}
                onChange={(e) =>
                  setFinanceParams((prev) => ({ ...prev, aprPct: Number(e.target.value) }))
                }
                className="w-full accent-red-600 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-red-500" />
                  Loan Term
                </span>
                <span className="font-mono font-black text-zinc-900 dark:text-white tabular-nums">
                  {financeParams.termMonths} months
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[36, 48, 60, 72].map((months) => (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setFinanceParams((prev) => ({ ...prev, termMonths: months }))}
                    className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      financeParams.termMonths === months
                        ? 'bg-red-600 text-white border-red-500'
                        : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-red-400'
                    }`}
                  >
                    {months}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Highlight Callout Strip */}
          {financeBreakdowns.length >= 2 && bestRetentionEntry && lowestNetCostEntry && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                      Strongest 5-Year Value Retention
                    </span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-white truncate block">
                      {bestRetentionEntry.car.year} {bestRetentionEntry.car.make}{' '}
                      {bestRetentionEntry.car.model} ({bestRetentionEntry.tier})
                    </span>
                  </div>
                </div>
                <span className="font-mono text-base font-black text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                  {bestRetentionEntry.fiveYearRetentionPct}% retained
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trophy className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 block">
                      Lowest True 5-Yr Net Ownership Cost
                    </span>
                    <span className="text-xs font-bold text-zinc-900 dark:text-white truncate block">
                      {lowestNetCostEntry.car.year} {lowestNetCostEntry.car.make}{' '}
                      {lowestNetCostEntry.car.model}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-base font-black text-blue-700 dark:text-blue-400 shrink-0 tabular-nums">
                  {lowestNetCostEntry.trueFiveYearNetCost < 0
                    ? `+${formatPrice(Math.abs(lowestNetCostEntry.trueFiveYearNetCost))} gain`
                    : formatPrice(lowestNetCostEntry.trueFiveYearNetCost)}
                </span>
              </div>
            </div>
          )}

          {/* 5-Year Resale Value Projection Curve (Recharts LineChart) */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 font-condensed">
                5-Year Projected Market Value Curve (Today → Year 5)
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                Collector icons appreciate · Modern sports &amp; EVs follow segment curves
              </span>
            </div>

            <div className="w-full h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={depreciationLineData} margin={{ top: 10, right: 20, left: 10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.25} />
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={{ stroke: '#52525b', strokeOpacity: 0.4 }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) =>
                      v >= 1000000
                        ? `$${(v / 1000000).toFixed(1)}M`
                        : v >= 1000
                        ? `$${Math.round(v / 1000)}k`
                        : `$${v}`
                    }
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={false}
                    tickLine={false}
                    width={62}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      return (
                        <div className="bg-zinc-950 text-white border border-zinc-700 rounded-xl p-3 shadow-xl text-xs space-y-1.5 min-w-[200px]">
                          <div className="font-bold text-amber-400 border-b border-zinc-800 pb-1 font-mono">
                            {label} Est. Market Value
                          </div>
                          {payload.map((entry) => (
                            <div
                              key={entry.dataKey as string}
                              className="flex items-center justify-between gap-4 font-mono"
                            >
                              <span style={{ color: entry.color }} className="font-sans font-semibold truncate max-w-[140px]">
                                {entry.name}
                              </span>
                              <span className="font-bold text-white">
                                {formatPrice(Number(entry.value || 0))}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  {financeBreakdowns.map((fb, idx) => (
                    <Line
                      key={fb.car.id}
                      type="monotone"
                      dataKey={fb.car.id}
                      name={`${fb.car.make} ${fb.car.model}`}
                      stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      activeDot={{ r: 5.5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Per-Car Monthly Payment & 5-Yr Depreciation Cards */}
          <div
            className={`grid gap-4 ${
              financeBreakdowns.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : financeBreakdowns.length === 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {financeBreakdowns.map((fb) => {
              const isAppreciating = fb.fiveYearDepreciation < 0;
              return (
                <div
                  key={fb.car.id}
                  className="apex-card-lift rounded-xl border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/45 dark:hover:border-red-500/45 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-zinc-200/80 dark:border-zinc-800">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider block">
                          {fb.car.year} {fb.car.make}
                        </span>
                        <h4 className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                          {fb.car.model}
                        </h4>
                      </div>
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 shrink-0">
                        {fb.fiveYearRetentionPct}% Ret.
                      </span>
                    </div>

                    {/* Hero Monthly Payment */}
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        Est. Monthly Loan
                      </span>
                      <span className="font-mono text-xl font-black text-zinc-900 dark:text-white tabular-nums">
                        {formatPrice(fb.monthlyPayment)}
                        <span className="text-[11px] font-semibold text-zinc-400">/mo</span>
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs font-mono tabular-nums">
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="font-sans">Down Payment ({financeParams.downPaymentPct}%)</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                          {formatPrice(fb.downPayment)}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="font-sans">Total Loan Interest</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                          {formatPrice(fb.totalInterestPaid)}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="font-sans">Year-5 Est. Value</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                          {formatPrice(fb.year5Value)}
                        </span>
                      </div>
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="font-sans">
                          {isAppreciating ? '5-Yr Value Gain' : '5-Yr Depreciation'}
                        </span>
                        <span
                          className={`font-bold ${
                            isAppreciating
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {isAppreciating
                            ? `+${formatPrice(Math.abs(fb.fiveYearDepreciation))}`
                            : `-${formatPrice(fb.fiveYearDepreciation)}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* True Net 5-Year Ownership Cost Footer */}
                  <div className="pt-3 border-t border-dashed border-zinc-200 dark:border-zinc-800 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
                        True 5-Yr Net Cost
                      </span>
                      <span
                        className={`font-mono font-black tabular-nums ${
                          fb.trueFiveYearNetCost < 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {fb.trueFiveYearNetCost < 0
                          ? `+${formatPrice(Math.abs(fb.trueFiveYearNetCost))}`
                          : formatPrice(fb.trueFiveYearNetCost)}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      Depreciation + Interest + 5-Yr Maint ({fb.tier})
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

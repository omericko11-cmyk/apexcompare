import React, { useState, useMemo } from 'react';
import { CarPart } from '../types';
import { formatPrice } from '../utils/calculations';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
  Cell,
  ReferenceLine
} from 'recharts';
import { BarChart3, Sparkles, ShieldCheck, DollarSign } from 'lucide-react';

interface PartAnalyticsPanelProps {
  selectedParts: CarPart[];
  allParts: CarPart[];
}

const SLOT_COLORS = ['#ef4444', '#f59e0b', '#38bdf8', '#10b981'];

export const PartAnalyticsPanel: React.FC<PartAnalyticsPanelProps> = ({
  selectedParts,
  allParts
}) => {
  const [chartTab, setChartTab] = useState<'scatter' | 'metrics'>('scatter');
  const [showFullCatalog, setShowFullCatalog] = useState<boolean>(true);

  const selectedIds = useMemo(() => new Set(selectedParts.map((p) => p.id)), [selectedParts]);

  const catalogBackgroundPoints = useMemo(() => {
    if (!showFullCatalog) return [];
    return allParts
      .filter((p) => !selectedIds.has(p.id))
      .map((p) => ({
        id: p.id,
        name: `${p.brand} ${p.name}`,
        brand: p.brand,
        category: p.category,
        price: p.price,
        qualityScore: p.qualityScore,
        durabilityScore: p.durabilityScore,
        overallRating: p.overallRating,
        valueIndex: Math.round((p.qualityScore / Math.max(1, p.price)) * 1000 * 10) / 10,
        z: Math.max(60, p.durabilityScore * 14)
      }));
  }, [allParts, selectedIds, showFullCatalog]);

  const selectedPoints = useMemo(() => {
    return selectedParts.map((p, idx) => ({
      id: p.id,
      name: `${p.brand} ${p.name}`,
      shortName: `${p.brand} ${p.name}`.length > 22 ? `${p.brand} ${p.category}` : `${p.brand} ${p.name}`,
      brand: p.brand,
      category: p.category,
      price: p.price,
      qualityScore: p.qualityScore,
      durabilityScore: p.durabilityScore,
      durabilityScaled: Math.round(p.durabilityScore * 10),
      verifiedBuyerScore: p.verifiedBuyerScore,
      ratingScaled: Math.round(p.overallRating * 20),
      overallRating: p.overallRating,
      valueIndex: Math.round((p.qualityScore / Math.max(1, p.price)) * 1000 * 10) / 10,
      color: SLOT_COLORS[idx % SLOT_COLORS.length],
      z: Math.max(130, p.durabilityScore * 22)
    }));
  }, [selectedParts]);

  // Average price & quality for sweet-spot reference lines
  const avgPrice = useMemo(() => {
    const pool = showFullCatalog ? allParts : selectedParts;
    if (pool.length === 0) return 0;
    return Math.round(pool.reduce((sum, p) => sum + p.price, 0) / pool.length);
  }, [allParts, selectedParts, showFullCatalog]);

  const avgQuality = useMemo(() => {
    const pool = showFullCatalog ? allParts : selectedParts;
    if (pool.length === 0) return 0;
    return Math.round(pool.reduce((sum, p) => sum + p.qualityScore, 0) / pool.length);
  }, [allParts, selectedParts, showFullCatalog]);

  const bestBangForBuck = useMemo(() => {
    if (selectedPoints.length === 0) return null;
    return [...selectedPoints].sort((a, b) => b.valueIndex - a.valueIndex)[0];
  }, [selectedPoints]);

  if (selectedParts.length === 0) return null;

  return (
    <section
      id="parts-price-quality-analytics"
      aria-label="Visual Price versus Quality Component Analytics"
      className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors"
    >
      <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-transparent" />

      {/* Header & Chart Mode Switcher */}
      <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-red-600 dark:text-red-400" />
            <h3 className="font-black italic text-base sm:text-lg text-zinc-900 dark:text-white uppercase font-condensed tracking-wide">
              Visual Price vs. Quality &amp; Durability Charts
            </h3>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Spot high-quality, lower-price sweet spots (top-left quadrant) and compare composite build ratings visually.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {chartTab === 'scatter' && (
            <button
              type="button"
              onClick={() => setShowFullCatalog((prev) => !prev)}
              className={`h-8 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                showFullCatalog
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                  : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
              }`}
            >
              {showFullCatalog ? 'Showing Full Catalog Context' : 'Selected Parts Only'}
            </button>
          )}

          <div className="flex p-1 bg-zinc-200/70 dark:bg-zinc-800 rounded-xl border border-zinc-300/70 dark:border-zinc-700 text-xs font-bold">
            <button
              id="parts-chart-tab-scatter"
              type="button"
              onClick={() => setChartTab('scatter')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                chartTab === 'scatter'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Price vs. Quality Map
            </button>
            <button
              id="parts-chart-tab-metrics"
              type="button"
              onClick={() => setChartTab('metrics')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                chartTab === 'metrics'
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Multi-Metric Scores
            </button>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Sweet-Spot Summary Ribbon */}
        {bestBangForBuck && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="px-4 py-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Top Value Sweet Spot
                </span>
                <div className="font-bold text-zinc-900 dark:text-white truncate mt-0.5">
                  {bestBangForBuck.name}
                </div>
              </div>
              <span className="font-mono font-black text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                {bestBangForBuck.valueIndex} pts/$1k
              </span>
            </div>

            <div className="px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                  <DollarSign className="w-3 h-3 text-red-500" />
                  Benchmark Avg Price
                </span>
                <div className="font-mono font-black text-zinc-900 dark:text-white text-sm mt-0.5 tabular-nums">
                  {formatPrice(avgPrice)}
                </div>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                {showFullCatalog ? `${allParts.length} parts` : `${selectedParts.length} active`}
              </span>
            </div>

            <div className="px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-red-500" />
                  Benchmark Avg Quality
                </span>
                <div className="font-mono font-black text-zinc-900 dark:text-white text-sm mt-0.5 tabular-nums">
                  {avgQuality} / 100
                </div>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Top-left = Best Value
              </span>
            </div>
          </div>
        )}

        {chartTab === 'scatter' ? (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 font-condensed">
                Retail Price (X) vs. Composite Quality Score (Y) — Bubble Size = Durability
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {selectedPoints.map((pt) => (
                  <span key={pt.id} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: pt.color }}
                    />
                    <span className="truncate max-w-[130px]">{pt.brand}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="w-full h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 16, right: 24, bottom: 16, left: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.25} />
                  <XAxis
                    type="number"
                    dataKey="price"
                    name="Price"
                    tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v}`)}
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={{ stroke: '#52525b', strokeOpacity: 0.4 }}
                    tickLine={false}
                  />
                  <YAxis
                    type="number"
                    dataKey="qualityScore"
                    name="Quality Score"
                    domain={[65, 100]}
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={false}
                    tickLine={false}
                    width={42}
                  />
                  <ZAxis type="number" dataKey="z" range={[70, 320]} />
                  {avgPrice > 0 && (
                    <ReferenceLine
                      x={avgPrice}
                      stroke="#71717a"
                      strokeDasharray="4 4"
                      strokeOpacity={0.55}
                    />
                  )}
                  {avgQuality > 0 && (
                    <ReferenceLine
                      y={avgQuality}
                      stroke="#71717a"
                      strokeDasharray="4 4"
                      strokeOpacity={0.55}
                    />
                  )}
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3', stroke: '#ef4444' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0].payload;
                      return (
                        <div className="bg-zinc-950 text-white border border-zinc-700 rounded-xl p-3 shadow-xl text-xs space-y-1.5 min-w-[210px]">
                          <div className="font-bold text-white border-b border-zinc-800 pb-1">
                            {pt.name}
                          </div>
                          <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                            {pt.category}
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-zinc-400">Market Avg Price:</span>
                            <span className="font-bold text-emerald-400">{formatPrice(pt.price)}</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-zinc-400">Quality Score:</span>
                            <span className="font-bold text-red-400">{pt.qualityScore} / 100</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-zinc-400">Durability:</span>
                            <span className="font-bold text-amber-400">{pt.durabilityScore} / 10</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-zinc-400">Owner Rating:</span>
                            <span className="font-bold text-white">{pt.overallRating} ★</span>
                          </div>
                          <div className="flex justify-between font-mono pt-1 border-t border-zinc-800">
                            <span className="text-zinc-400">Value Index:</span>
                            <span className="font-black text-sky-400">{pt.valueIndex} pts/$1k</span>
                          </div>
                        </div>
                      );
                    }}
                  />

                  {showFullCatalog && catalogBackgroundPoints.length > 0 && (
                    <Scatter
                      name="Other Catalog Parts"
                      data={catalogBackgroundPoints}
                      fill="#71717a"
                      fillOpacity={0.32}
                    />
                  )}

                  <Scatter name="Selected Parts" data={selectedPoints}>
                    {selectedPoints.map((pt) => (
                      <Cell
                        key={pt.id}
                        fill={pt.color}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/60 p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 font-condensed">
              Selected Components Normalized Score Comparison (0 – 100 Scale)
            </div>
            <div className="w-full h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={selectedPoints}
                  margin={{ top: 10, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#52525b" strokeOpacity={0.25} />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={{ stroke: '#52525b', strokeOpacity: 0.4 }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#a1a1aa' }}
                    axisLine={false}
                    tickLine={false}
                    width={38}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(220, 38, 38, 0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const row = payload[0].payload;
                      return (
                        <div className="bg-zinc-950 text-white border border-zinc-700 rounded-xl p-3 shadow-xl text-xs space-y-1.5 min-w-[200px]">
                          <div className="font-bold text-white border-b border-zinc-800 pb-1">
                            {row.name}
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-red-400">Quality Score:</span>
                            <span>{row.qualityScore} / 100</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-amber-400">Durability:</span>
                            <span>{row.durabilityScore} / 10</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-emerald-400">Verified Recommend:</span>
                            <span>{row.verifiedBuyerScore}%</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-sky-400">Star Rating:</span>
                            <span>{row.overallRating} / 5.0</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="qualityScore" name="Quality (/100)" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="durabilityScaled" name="Durability (×10)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="verifiedBuyerScore" name="Verified Buyer %" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ratingScaled" name="Star Rating (×20)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

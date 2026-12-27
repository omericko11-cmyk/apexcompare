import React, { useState, useRef } from 'react';
import { CarPart } from '../types';
import { formatPrice, getPartWinners } from '../utils/calculations';
import { 
  Trophy, 
  Star, 
  ShieldCheck, 
  Wrench, 
  DollarSign, 
  Sparkles, 
  Plus, 
  X, 
  CheckCircle2, 
  ThumbsUp, 
  Layers, 
  Volume2, 
  MessageSquare,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PART_PRESET_COMPARISONS } from '../data/partsData';
import { getAccuratePartImage } from '../utils/partImages';
import { PartAnalyticsPanel } from './PartAnalyticsPanel';

interface PartComparisonViewProps {
  selectedParts: (CarPart | null)[];
  allParts: CarPart[];
  onSelectSlotPart: (slotIndex: number) => void;
  onRemoveSlotPart: (slotIndex: number) => void;
  onAddSlot: () => void;
  onLoadPreset: (partIds: string[]) => void;
  onOpenAddCustomPart: () => void;
}

export const PartComparisonView: React.FC<PartComparisonViewProps> = ({
  selectedParts,
  allParts,
  onSelectSlotPart,
  onRemoveSlotPart,
  onAddSlot,
  onLoadPreset,
  onOpenAddCustomPart
}) => {
  const [highlightWinners, setHighlightWinners] = useState(true);

  // Horizontal scroll refs
  const presetsScrollRef = useRef<HTMLDivElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);

  const scrollPresets = (direction: 'left' | 'right') => {
    if (presetsScrollRef.current) {
      const amount = direction === 'left' ? -300 : 300;
      presetsScrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  const scrollTable = (direction: 'left' | 'right') => {
    if (tableScrollRef.current) {
      const amount = direction === 'left' ? -250 : 250;
      tableScrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  const activeParts = selectedParts.filter((p): p is CarPart => p !== null);
  const winners = getPartWinners(activeParts);

  return (
    <div className="space-y-8 pb-16">
      {/* Preset Matchups */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border border-zinc-200 dark:border-zinc-800 shadow-xs transition-colors">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h3 className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-wider font-condensed">
            Curated Component Showdowns
          </h3>
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700">
            <button
              id="scroll-part-presets-left"
              onClick={() => scrollPresets('left')}
              className="p-1.5 rounded hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
              title="Scroll matchups left"
              aria-label="Scroll matchups left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              id="scroll-part-presets-right"
              onClick={() => scrollPresets('right')}
              className="p-1.5 rounded hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
              title="Scroll matchups right"
              aria-label="Scroll matchups right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div 
          ref={presetsScrollRef}
          onWheel={handleHorizontalWheel}
          className="flex gap-3 overflow-x-auto custom-scrollbar touch-pan-x pb-1.5 scroll-smooth"
        >
          {PART_PRESET_COMPARISONS.map((preset, idx) => (
            <button
              key={idx}
              id={`part-preset-${idx}`}
              onClick={() => onLoadPreset(preset.partIds)}
              className="text-left p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-red-500 dark:hover:border-red-500 hover:bg-red-50/40 dark:hover:bg-red-950/20 transition-all group shrink-0 min-w-[230px] sm:min-w-[260px] bg-zinc-50/50 dark:bg-zinc-950/40 cursor-pointer"
            >
              <div className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-1">
                {preset.title}
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1">
                {preset.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-zinc-900 px-4 sm:px-5 py-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs transition-colors">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
            Comparing {activeParts.length} of {selectedParts.length} components
          </span>

          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700 hidden sm:inline">·</span>

          <button
            id="toggle-part-winner-highlight"
            onClick={() => setHighlightWinners(!highlightWinners)}
            className={`h-8 flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              highlightWinners
                ? 'bg-red-600 text-white shadow-2xs'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>{highlightWinners ? 'Winners Highlighted' : 'Highlight Winners'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {selectedParts.length < 4 && (
            <button
              id="add-part-slot-btn"
              onClick={onAddSlot}
              className="h-9 flex items-center gap-1.5 px-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Part Slot</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Component Slot Cards */}
      <div className={`grid gap-5 ${
        selectedParts.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 
        selectedParts.length === 3 ? 'grid-cols-1 md:grid-cols-3' : 
        'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      }`}>
        {selectedParts.map((part, idx) => (
          <div
            key={idx}
            id={`part-slot-${idx}`}
            className="apex-card-lift group/part bg-white dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/60 dark:hover:border-red-500/50 shadow-sm hover:shadow-xl hover:shadow-red-600/10 overflow-hidden flex flex-col justify-between relative"
          >
            {part ? (
              <div>
                {/* Part Studio Image with Editorial Scrim */}
                <div className="relative aspect-[4/3] bg-zinc-950 overflow-hidden">
                  <img
                    src={part.imageUrl || getAccuratePartImage(part.category, part.name)}
                    alt={part.name}
                    className="w-full h-full object-cover group-hover/part:scale-105 transition-transform duration-500 ease-out"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = getAccuratePartImage(part.category, part.name);
                      if (e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-zinc-950/90 via-zinc-950/20 to-zinc-950/15" />

                  <div className="absolute top-3 left-3 bg-zinc-950/75 backdrop-blur-md text-white font-mono text-[11px] font-black tracking-widest px-2.5 py-1 rounded-md border border-white/15">
                    0{idx + 1}
                  </div>

                  <button
                    id={`remove-part-slot-${idx}`}
                    type="button"
                    onClick={() => onRemoveSlotPart(idx)}
                    className="absolute top-3 right-3 h-7 w-7 inline-flex items-center justify-center bg-zinc-950/75 hover:bg-red-600 text-white rounded-md shadow-sm backdrop-blur-md border border-white/15 transition-colors cursor-pointer"
                    title="Remove or swap component"
                    aria-label={`Remove ${part.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>

                  <div className="absolute inset-x-0 bottom-0 p-4 pt-8">
                    <div className="text-[11px] font-bold text-red-400 uppercase tracking-[0.14em] drop-shadow-xs">
                      {part.brand} · {part.category}
                    </div>
                    <h2 className="text-lg font-black italic text-white font-condensed tracking-tight leading-tight mt-0.5 line-clamp-2 drop-shadow-xs">
                      {part.name}
                    </h2>
                  </div>
                </div>

                {/* Info Card Body */}
                <div className="p-4">
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                    PN: {part.partNumber}
                  </div>

                  {/* Price & Composite Quality Score Row */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <div>
                      <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Market Avg</div>
                      <div className={`text-xl font-black font-mono tabular-nums ${
                        highlightWinners && winners.price === part.id
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-zinc-900 dark:text-white'
                      }`}>
                        {formatPrice(part.price)}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Quality Score</div>
                      <div className="flex items-center justify-end gap-1 text-red-600 dark:text-red-400 font-black font-mono tabular-nums text-lg">
                        <ShieldCheck className="w-4 h-4" />
                        <span>{part.qualityScore}</span>
                        <span className="text-[10px] text-zinc-400 font-normal">/100</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center justify-center min-h-[220px] bg-zinc-50 dark:bg-zinc-900/50 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl m-3">
                <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-400 flex items-center justify-center mb-3">
                  <Plus className="w-6 h-6" />
                </div>
                <div className="font-bold text-zinc-700 dark:text-zinc-300 text-sm">Slot {idx + 1} Empty</div>
                <p className="text-xs text-zinc-400 mb-4 max-w-[200px]">
                  Select a performance part to compare price, reviews, build quality, and durability.
                </p>
                <button
                  id={`select-part-for-slot-${idx}`}
                  onClick={() => onSelectSlotPart(idx)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 shadow-xs transition-colors cursor-pointer"
                >
                  Choose Part
                </button>
              </div>
            )}

            {part && (
              <div className="p-3 bg-zinc-50/80 dark:bg-zinc-900/80 border-t border-zinc-100 dark:border-zinc-800 flex gap-2">
                <button
                  id={`swap-part-slot-${idx}`}
                  onClick={() => onSelectSlotPart(idx)}
                  className="flex-1 py-1.5 px-3 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 hover:border-red-400 rounded-lg text-xs font-bold transition-colors text-center cursor-pointer"
                >
                  Swap Component
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Visual Price vs. Quality & Multi-Metric Charts */}
      {activeParts.length > 0 && (
        <PartAnalyticsPanel selectedParts={activeParts} allParts={allParts} />
      )}

      {/* Comprehensive Parts Quality & Review Comparison Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-hidden transition-colors">
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-base text-zinc-900 dark:text-white uppercase font-condensed tracking-wide flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-red-600 dark:text-red-400" />
              Price & Quality Evaluation Matrix (Reviews & Materials)
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Evaluating consumer review aggregates, verified owner sentiment, material metallurgy, and durability scores.
            </p>
          </div>
          {/* Sideways Scroll Buttons */}
          <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg p-1 shadow-2xs self-end sm:self-auto">
            <button
              id="part-table-scroll-left-btn"
              onClick={() => scrollTable('left')}
              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
              title="Scroll table left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[10px] uppercase font-bold text-zinc-400 px-1 select-none">Sideways</span>
            <button
              id="part-table-scroll-right-btn"
              onClick={() => scrollTable('right')}
              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
              title="Scroll table right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div 
          ref={tableScrollRef}
          onWheel={handleHorizontalWheel}
          className="overflow-x-auto custom-scrollbar touch-pan-x overscroll-x-contain pb-2"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                <th className="p-4 text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider w-60 shrink-0 sticky left-0 bg-white dark:bg-zinc-900 z-20 shadow-xs border-r border-zinc-200 dark:border-zinc-800">
                  Quality & Performance Metric
                </th>
                {selectedParts.map((part, idx) => (
                  <th key={idx} className="p-4 text-xs font-bold text-zinc-900 dark:text-white uppercase border-l border-zinc-100 dark:border-zinc-800 min-w-[220px]">
                    {part ? (
                      <div>
                        <span className="text-red-600 dark:text-red-400">{part.brand}</span>
                        <div className="text-zinc-900 dark:text-white font-semibold normal-case truncate max-w-[200px]">
                          {part.name}
                        </div>
                      </div>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-600 italic">Slot {idx + 1} Empty</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
              {/* SECTION 1: PRICE & VALUE */}
              <tr className="bg-red-50/40 dark:bg-red-950/20">
                <td colSpan={selectedParts.length + 1} className="py-2.5 px-4 text-xs font-extrabold text-red-700 dark:text-red-400 uppercase tracking-wider">
                  Pricing & Value Index
                </td>
              </tr>

              {/* Price */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <span>Retail Price</span>
                </td>
                {selectedParts.map((part, idx) => {
                  if (!part) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                  const isWinner = winners.price === part.id;
                  return (
                    <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                      highlightWinners && isWinner ? 'bg-emerald-50/50 dark:bg-emerald-950/30 font-bold' : ''
                    }`}>
                      <div className="font-mono text-base font-bold text-zinc-900 dark:text-white">
                        {formatPrice(part.price)}
                      </div>
                      {highlightWinners && isWinner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                          <Trophy className="w-3 h-3" /> Most Affordable
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* Quality-to-Price Value Score */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <div>
                    <div>Price-to-Quality Value</div>
                    <div className="text-[11px] font-normal text-zinc-400">Quality score per $1,000</div>
                  </div>
                </td>
                {selectedParts.map((part, idx) => {
                  if (!part) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                  const valueIndex = Math.round((part.qualityScore / part.price) * 1000 * 10) / 10;
                  const isWinner = winners.bestValue === part.id;
                  return (
                    <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                      highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                    }`}>
                      <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                        {valueIndex} pts / $1k
                      </div>
                      {highlightWinners && isWinner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-0.5">
                          <Trophy className="w-3 h-3" /> Best Bang for Buck
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* SECTION 2: CUSTOMER REVIEWS & OWNER SATISFACTION */}
              <tr className="bg-zinc-100/70 dark:bg-zinc-800/60">
                <td colSpan={selectedParts.length + 1} className="py-2.5 px-4 text-xs font-extrabold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                  Customer Reviews & Satisfaction Metrics
                </td>
              </tr>

              {/* Overall Star Rating */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                  <span>Overall Rating</span>
                </td>
                {selectedParts.map((part, idx) => {
                  if (!part) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                  const isWinner = winners.rating === part.id;
                  return (
                    <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                      highlightWinners && isWinner ? 'bg-amber-50/50 dark:bg-amber-950/30 font-bold' : ''
                    }`}>
                      <div className="flex items-center gap-1.5">
                        <div className="flex text-amber-500">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={`w-4 h-4 ${
                                i < Math.floor(part.overallRating) ? 'fill-amber-500' : 'text-zinc-300 dark:text-zinc-600'
                              }`} 
                            />
                          ))}
                        </div>
                        <span className="font-mono font-bold text-zinc-900 dark:text-white text-base">
                          {part.overallRating}
                        </span>
                        <span className="text-xs text-zinc-400">/ 5.0</span>
                      </div>
                      {highlightWinners && isWinner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                          <Trophy className="w-3 h-3" /> Highest Rated
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* Total Verified Reviews Count */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <span>Total Verified Reviews</span>
                </td>
                {selectedParts.map((part, idx) => {
                  if (!part) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                  const isWinner = winners.reviewCount === part.id;
                  return (
                    <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                      highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                    }`}>
                      <div className="font-mono text-zinc-900 dark:text-white font-bold">
                        {part.reviewCount.toLocaleString()} reviews
                      </div>
                      {highlightWinners && isWinner && (
                        <span className="text-[11px] text-red-600 dark:text-red-400 font-bold">
                          Most Community Tested
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* Verified Buyer Recommendation Rate */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <ThumbsUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Verified Buyer Recommendation</span>
                </td>
                {selectedParts.map((part, idx) => {
                  if (!part) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                  const isWinner = winners.verifiedBuyer === part.id;
                  return (
                    <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                      highlightWinners && isWinner ? 'bg-emerald-50/50 dark:bg-emerald-950/30 font-bold' : ''
                    }`}>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                          {part.verifiedBuyerScore}%
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">would recommend</span>
                      </div>
                      <div className="w-32 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="h-full bg-emerald-600 rounded-full" 
                          style={{ width: `${part.verifiedBuyerScore}%` }}
                        />
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* SECTION 3: ENGINEERING QUALITY & DURABILITY */}
              <tr className="bg-zinc-100/70 dark:bg-zinc-800/60">
                <td colSpan={selectedParts.length + 1} className="py-2.5 px-4 text-xs font-extrabold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                  Engineering Metallurgy & Durability
                </td>
              </tr>

              {/* Quality Composite Score */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors bg-red-50/20 dark:bg-red-950/10">
                <td className="p-4 font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                  <div>
                    <div>Composite Quality Score</div>
                    <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Grade, materials & defect rate</div>
                  </div>
                </td>
                {selectedParts.map((part, idx) => {
                  if (!part) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                  const isWinner = winners.qualityScore === part.id;
                  return (
                    <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                      highlightWinners && isWinner ? 'bg-red-100/50 dark:bg-red-950/30 font-bold' : ''
                    }`}>
                      <div className="flex items-baseline gap-1">
                        <span className={`text-2xl font-black font-mono ${
                          isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'
                        }`}>
                          {part.qualityScore}
                        </span>
                        <span className="text-xs text-zinc-400 font-mono">/ 100</span>
                      </div>
                      {highlightWinners && isWinner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-1 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded border border-red-200 dark:border-red-800">
                          <Trophy className="w-3 h-3" /> Top Quality Leader
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* Durability Score (1-10) */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Durability & Longevity</td>
                {selectedParts.map((part, idx) => {
                  if (!part) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                  const isWinner = winners.durability === part.id;
                  return (
                    <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                      highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                    }`}>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-zinc-900 dark:text-white text-base">
                          {part.durabilityScore} / 10
                        </span>
                      </div>
                      <div className="w-28 h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="h-full bg-red-600 rounded-full" 
                          style={{ width: `${part.durabilityScore * 10}%` }}
                        />
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Build Material */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <span>Build Material</span>
                </td>
                {selectedParts.map((part, idx) => (
                  <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 font-medium">
                    {part ? part.buildMaterial : '-'}
                  </td>
                ))}
              </tr>

              {/* Performance Gain Index */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Performance Improvement</td>
                {selectedParts.map((part, idx) => (
                  <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs font-semibold text-red-600 dark:text-red-400">
                    {part ? part.performanceGain : '-'}
                  </td>
                ))}
              </tr>

              {/* Warranty */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Warranty Coverage</td>
                {selectedParts.map((part, idx) => (
                  <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200">
                    {part ? (
                      <span className="font-semibold">{part.warranty}</span>
                    ) : '-'}
                  </td>
                ))}
              </tr>

              {/* Installation Difficulty */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <span>Ease of Installation</span>
                </td>
                {selectedParts.map((part, idx) => (
                  <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800">
                    {part ? (
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        part.easeOfInstallation === 'DIY Beginner' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800' :
                        part.easeOfInstallation === 'DIY Intermediate' ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800' :
                        part.easeOfInstallation === 'Advanced DIY' ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800' :
                        'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
                      }`}>
                        {part.easeOfInstallation}
                      </span>
                    ) : '-'}
                  </td>
                ))}
              </tr>

              {/* NVH Noise Level */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <span>Cabin Noise / NVH</span>
                </td>
                {selectedParts.map((part, idx) => (
                  <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300">
                    {part ? part.noiseVibrationHarshness : '-'}
                  </td>
                ))}
              </tr>

              {/* Compatible Vehicles */}
              <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Fitment & Compatibility</td>
                {selectedParts.map((part, idx) => (
                  <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800">
                    {part ? (
                      <div className="flex flex-wrap gap-1">
                        {part.compatibleVehicles.slice(0, 3).map((veh, i) => (
                          <span key={i} className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                            {veh}
                          </span>
                        ))}
                        {part.compatibleVehicles.length > 3 && (
                          <span className="text-[10px] text-zinc-400 font-semibold self-center">
                            +{part.compatibleVehicles.length - 3} more
                          </span>
                        )}
                      </div>
                    ) : '-'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Real Customer Reviews Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xs space-y-6 transition-colors">
        <div className="border-b border-zinc-100 dark:border-zinc-800 pb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white font-condensed uppercase flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-red-600 dark:text-red-400" />
              Verified Community Reviews & Driver Feedback
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Unbiased long-term impressions, track testing notes, pros, and cons submitted by owners.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeParts.map((part) => (
            <div key={part.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-red-600 dark:text-red-400 uppercase">{part.brand}</span>
                  <div className="flex items-center gap-1 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>{part.overallRating}</span>
                  </div>
                </div>
                <h4 className="font-bold text-sm text-zinc-900 dark:text-white line-clamp-1 mb-3">
                  {part.name}
                </h4>

                {/* Review Snippets */}
                <div className="space-y-3">
                  {part.reviews.map((rev) => (
                    <div key={rev.id} className="p-3 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs space-y-1.5 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-zinc-900 dark:text-white">{rev.author}</span>
                        {rev.verifiedBuyer && (
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-200 dark:border-emerald-800">
                            <CheckCircle2 className="w-3 h-3" /> Verified Buyer
                          </span>
                        )}
                      </div>
                      <p className="text-zinc-600 dark:text-zinc-300 italic">"{rev.comment}"</p>
                      <div className="pt-1.5 border-t border-zinc-100 dark:border-zinc-700 flex flex-col gap-1 text-[11px]">
                        <div className="text-emerald-700 dark:text-emerald-400">
                          <span className="font-bold">PROS:</span> {rev.pros}
                        </div>
                        <div className="text-amber-800 dark:text-amber-400">
                          <span className="font-bold">CONS:</span> {rev.cons}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

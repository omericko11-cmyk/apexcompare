import React, { useState, useRef } from 'react';
import { Car, UnitSystem, SavedMatchup } from '../types';
import { 
  formatPrice, 
  formatSpeed, 
  formatTorque, 
  formatWeight, 
  formatBraking, 
  formatDownforce,
  formatPower,
  calculatePowerToWeight, 
  getCarWinners 
} from '../utils/calculations';
import { 
  Trophy, 
  Zap, 
  Gauge, 
  Scale, 
  Flame, 
  DollarSign, 
  Activity, 
  Shield, 
  Plus, 
  X, 
  RotateCcw, 
  BarChart3, 
  TableProperties, 
  Check, 
  ArrowUpRight,
  Info,
  Timer,
  Wind,
  Flag,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Bookmark,
  Trash2
} from 'lucide-react';
import { CAR_PRESET_COMPARISONS } from '../data/carsData';
import { PerformanceAnalyticsPanel } from './PerformanceAnalyticsPanel';
import { DragRaceSimulation } from './DragRaceSimulation';
import { OwnershipCostPanel } from './OwnershipCostPanel';
import { EngineAudioRevPanel } from './EngineAudioRevPanel';
import { calculateOwnershipCosts, getOwnershipWinners } from '../utils/ownershipCosts';

interface CarComparisonViewProps {
  selectedCars: (Car | null)[];
  allCars: Car[];
  unitSystem: UnitSystem;
  onSelectSlotCar: (slotIndex: number) => void;
  onRemoveSlotCar: (slotIndex: number) => void;
  onAddSlot: () => void;
  onLoadPreset: (carIds: string[]) => void;
  onOpenAddCustomCar: () => void;
  onUpdateCarImage?: (carId: string, newUrl: string) => void;
  onOpenAiAddCar?: (slotIndex?: number) => void;
  savedMatchups?: SavedMatchup[];
  onSaveCurrentMatchup?: (title: string) => void;
  onDeleteSavedMatchup?: (id: string) => void;
}

export const CarComparisonView: React.FC<CarComparisonViewProps> = ({
  selectedCars,
  allCars,
  unitSystem,
  onSelectSlotCar,
  onRemoveSlotCar,
  onAddSlot,
  onLoadPreset,
  onOpenAddCustomCar,
  onUpdateCarImage,
  onOpenAiAddCar,
  savedMatchups = [],
  onSaveCurrentMatchup,
  onDeleteSavedMatchup
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'visual' | 'drag'>('table');
  const [highlightWinners, setHighlightWinners] = useState(true);
  const [syncingCarId, setSyncingCarId] = useState<string | null>(null);
  const [syncedCarToast, setSyncedCarToast] = useState<{ id: string; message: string } | null>(null);
  const [matchupTab, setMatchupTab] = useState<'featured' | 'saved'>('featured');
  const [matchupSavedToast, setMatchupSavedToast] = useState(false);

  // Horizontal scroll refs
  const presetsScrollRef = useRef<HTMLDivElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);

  const scrollPresets = (direction: 'left' | 'right') => {
    if (presetsScrollRef.current) {
      const amount = direction === 'left' ? -320 : 320;
      presetsScrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  const scrollTable = (direction: 'left' | 'right') => {
    if (tableScrollRef.current) {
      const amount = direction === 'left' ? -280 : 280;
      tableScrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  const handleSyncCarWithCarImagery = async (car: Car) => {
    if (!onUpdateCarImage) return;
    setSyncingCarId(car.id);
    try {
      const params = new URLSearchParams({
        make: car.make,
        model: car.model,
        year: String(car.year),
        force: 'true'
      });
      const res = await fetch(`/api/car-imagery?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          onUpdateCarImage(car.id, data.imageUrl);
          setSyncedCarToast({ id: car.id, message: `⚡ Photo Synced via ${data.source || 'CarImagery API'}` });
          setTimeout(() => setSyncedCarToast(null), 3000);
        }
      }
    } catch (err) {
      console.error('CarImagery sync error:', err);
    } finally {
      setSyncingCarId(null);
    }
  };

  // Active non-null cars
  const activeCars = selectedCars.filter((c): c is Car => c !== null);
  const winners = getCarWinners(activeCars);
  const ownershipWinners = getOwnershipWinners(activeCars);

  // Maximum benchmark values for visual bars
  const maxBenchmarkHp = Math.max(1050, ...activeCars.map(c => c.hp));
  const maxBenchmarkTorque = Math.max(1050, ...activeCars.map(c => c.torque));
  const maxBenchmarkSpeed = Math.max(220, ...activeCars.map(c => c.maxSpeed));
  const maxBenchmarkPw = Math.max(0.25, ...activeCars.map(c => c.hp / c.weight));

  return (
    <div className="space-y-8 pb-16">
      {/* Preset & Saved Matchups Ribbon */}
      <div className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors">
        <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-transparent" />
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-3">
              <div className="flex p-0.5 bg-zinc-100 dark:bg-zinc-800/90 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">
                <button
                  id="matchups-tab-featured"
                  type="button"
                  onClick={() => setMatchupTab('featured')}
                  className={`px-3 py-1 rounded-md transition-all whitespace-nowrap cursor-pointer ${
                    matchupTab === 'featured'
                      ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  Featured Matchups
                </button>
                <button
                  id="matchups-tab-saved"
                  type="button"
                  onClick={() => setMatchupTab('saved')}
                  className={`px-3 py-1 rounded-md transition-all whitespace-nowrap cursor-pointer ${
                    matchupTab === 'saved'
                      ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  Saved ({savedMatchups.length})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onSaveCurrentMatchup && activeCars.length >= 2 && (
                <button
                  id="save-current-matchup-btn"
                  type="button"
                  onClick={() => {
                    const defaultTitle = activeCars.map(c => c.model).slice(0, 3).join(' vs ');
                    onSaveCurrentMatchup(defaultTitle);
                    setMatchupSavedToast(true);
                    setMatchupTab('saved');
                    setTimeout(() => setMatchupSavedToast(false), 2500);
                  }}
                  className="h-8 px-3 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:border-red-400/70 dark:hover:border-red-500/50 hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
                  title="Save the current set of compared cars to your browser"
                >
                  <Bookmark className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  <span>{matchupSavedToast ? 'Matchup Saved' : 'Save Matchup'}</span>
                </button>
              )}

              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700">
                <button
                  id="scroll-presets-left"
                  type="button"
                  onClick={() => scrollPresets('left')}
                  className="p-1.5 rounded hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
                  title="Scroll matchups left"
                  aria-label="Scroll matchups left"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  id="scroll-presets-right"
                  type="button"
                  onClick={() => scrollPresets('right')}
                  className="p-1.5 rounded hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
                  title="Scroll matchups right"
                  aria-label="Scroll matchups right"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div 
            ref={presetsScrollRef}
            onWheel={handleHorizontalWheel}
            className="flex gap-3 overflow-x-auto custom-scrollbar touch-pan-x pb-1.5 scroll-smooth"
          >
            {matchupTab === 'featured' ? (
              CAR_PRESET_COMPARISONS.map((preset, idx) => (
                <button
                  key={idx}
                  id={`car-preset-${idx}`}
                  type="button"
                  onClick={() => onLoadPreset(preset.carIds)}
                  className="apex-card-lift text-left p-3.5 rounded-xl border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/70 dark:hover:border-red-500/60 hover:bg-red-50/40 dark:hover:bg-red-950/20 hover:shadow-md hover:shadow-red-600/10 group shrink-0 min-w-[235px] sm:min-w-[265px] bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-1">
                      {preset.title}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-red-500 shrink-0 transition-colors" />
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1">
                    {preset.description}
                  </p>
                </button>
              ))
            ) : savedMatchups.length === 0 ? (
              <div className="w-full py-5 px-4 text-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                No saved matchups yet. Select 2 or more cars and click “Save Matchup” to bookmark your favorite battles locally.
              </div>
            ) : (
              savedMatchups.map((matchup) => (
                <div
                  key={matchup.id}
                  className="apex-card-lift flex items-start justify-between gap-2 p-3.5 rounded-xl border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/70 dark:hover:border-red-500/60 hover:shadow-md hover:shadow-red-600/10 shrink-0 min-w-[240px] sm:min-w-[270px] bg-zinc-50/70 dark:bg-zinc-950/60"
                >
                  <button
                    type="button"
                    onClick={() => onLoadPreset(matchup.carIds)}
                    className="text-left flex-1 min-w-0 cursor-pointer group"
                  >
                    <div className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-1">
                      {matchup.title}
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1">
                      {matchup.description} · {matchup.createdAt}
                    </p>
                  </button>
                  {onDeleteSavedMatchup && (
                    <button
                      type="button"
                      onClick={() => onDeleteSavedMatchup(matchup.id)}
                      className="p-1 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0 cursor-pointer"
                      title="Delete saved matchup"
                      aria-label={`Delete ${matchup.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Control Bar: View toggles & slot count */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white/95 dark:bg-zinc-900/95 px-4 sm:px-5 py-3.5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm transition-colors">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-mono tabular-nums whitespace-nowrap">
            {activeCars.length}/{selectedCars.length} Active Slots
          </span>

          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700 hidden sm:inline">·</span>

          <button
            id="toggle-winner-highlight"
            onClick={() => setHighlightWinners(!highlightWinners)}
            className={`h-8 flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              highlightWinners
                ? 'bg-linear-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/25'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>{highlightWinners ? 'Winners Highlighted' : 'Highlight Winners'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Table vs Visual Bar vs Drag View */}
          <div className="flex p-1 bg-zinc-100 dark:bg-zinc-800/90 rounded-xl border border-zinc-200 dark:border-zinc-700">
            <button
              id="view-table-btn"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                viewMode === 'table' 
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs' 
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <TableProperties className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span>Spec Matrix</span>
            </button>
            <button
              id="view-visual-btn"
              onClick={() => setViewMode('visual')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                viewMode === 'visual' 
                  ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs' 
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span>Gauges</span>
            </button>
            <button
              id="view-drag-btn"
              onClick={() => setViewMode('drag')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                viewMode === 'drag' 
                  ? 'bg-linear-to-r from-red-600 to-amber-500 text-white shadow-sm shadow-red-600/30' 
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Race &amp; Track Sim</span>
            </button>
          </div>

          {selectedCars.length < 4 && (
            <button
              id="add-comparison-slot-btn"
              onClick={onAddSlot}
              className="h-9 flex items-center gap-1.5 px-3.5 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-xl text-xs font-bold hover:bg-red-600 hover:text-white hover:border-red-600 dark:hover:bg-red-600 dark:hover:text-white transition-all whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Slot</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Car Cards Header Row — Showroom Editorial Cards */}
      <section aria-label="Vehicle Slots" className={`grid gap-5 ${
        selectedCars.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 
        selectedCars.length === 3 ? 'grid-cols-1 md:grid-cols-3' : 
        'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      }`}>
        {selectedCars.map((car, idx) => (
          <article
            key={idx}
            id={`car-slot-${idx}`}
            className="apex-card-lift group/card bg-white dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/60 dark:hover:border-red-500/50 shadow-sm hover:shadow-xl hover:shadow-red-600/10 overflow-hidden flex flex-col justify-between relative"
          >
            {car ? (
              <div>
                {/* Vehicle Image Container with Editorial Scrim */}
                <figure className="relative aspect-[16/10] bg-zinc-950 overflow-hidden m-0">
                  <img
                    src={car.imageUrl}
                    alt={`${car.year} ${car.make} ${car.model}`}
                    className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500 ease-out"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80';
                    }}
                  />
                  {/* Measured Bottom Gradient Scrim for Crisp Typography */}
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-zinc-950/92 via-zinc-950/25 to-zinc-950/20" />

                  {/* Minimal Top-Left Slot Number */}
                  <div className="absolute top-3 left-3 bg-zinc-950/75 backdrop-blur-md text-white font-mono text-[11px] font-black tracking-widest px-2.5 py-1 rounded-md border border-white/15">
                    0{idx + 1}
                  </div>

                  {/* Top-Right Compact Utility Controls */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {onUpdateCarImage && (
                      <button
                        id={`sync-carimagery-slot-${idx}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSyncCarWithCarImagery(car);
                        }}
                        disabled={syncingCarId === car.id}
                        className="h-7 px-2 bg-zinc-950/75 hover:bg-black text-white text-[10px] font-bold rounded-md shadow-sm backdrop-blur-md flex items-center gap-1 transition-all cursor-pointer border border-white/15 hover:border-amber-400/70"
                        title="Fetch live photo with CarImagery API"
                      >
                        <Zap className={`w-3 h-3 text-amber-400 ${syncingCarId === car.id ? 'animate-spin' : ''}`} />
                        <span>{syncingCarId === car.id ? 'Syncing' : 'Photo'}</span>
                      </button>
                    )}

                    <button
                      id={`remove-car-slot-${idx}`}
                      type="button"
                      onClick={() => onRemoveSlotCar(idx)}
                      className="h-7 w-7 inline-flex items-center justify-center bg-zinc-950/75 hover:bg-red-600 text-white rounded-md shadow-sm backdrop-blur-md border border-white/15 transition-colors cursor-pointer"
                      title="Remove or replace vehicle"
                      aria-label={`Remove ${car.make} ${car.model}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Synced confirmation overlay */}
                  {syncedCarToast?.id === car.id && (
                    <div className="absolute inset-x-3 top-12 bg-emerald-600/95 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg text-center shadow-lg backdrop-blur-xs animate-in fade-in duration-150">
                      {syncedCarToast.message}
                    </div>
                  )}

                  {/* Editorial Vehicle Title Overlay on Scrim */}
                  <div className="absolute inset-x-0 bottom-0 p-4 pt-8">
                    <div className="text-[11px] font-bold text-red-400 uppercase tracking-[0.14em] drop-shadow-xs">
                      {car.year} {car.make}
                    </div>
                    <h2 className="text-2xl font-black italic text-white font-condensed tracking-tight leading-none mt-0.5 drop-shadow-xs line-clamp-1">
                      {car.model}
                    </h2>
                  </div>
                </figure>

                {/* Main Specs Quick Telemetry Block */}
                <div className="p-4">
                  {/* Unboxed Trim & Category Line */}
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                    <span className="truncate font-medium">
                      {car.trim}
                      {car.badge ? ` · ${car.badge}` : ''}
                    </span>
                  </div>

                  {/* Prominent Market Average Price Row */}
                  <div className="flex items-baseline justify-between pb-3.5 border-b border-zinc-100 dark:border-zinc-800">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 uppercase font-bold tracking-wider">
                      Market Avg
                    </span>
                    <span className={`text-xl font-black font-mono tabular-nums tracking-tight ${
                      highlightWinners && winners.price === car.id
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-900 dark:text-white'
                    }`}>
                      {formatPrice(car.price)}
                    </span>
                  </div>

                  {/* Clean Hairline-Divided 3-Column Inline Telemetry Strip */}
                  <div className="grid grid-cols-3 divide-x divide-zinc-200/80 dark:divide-zinc-800 pt-3.5 text-left">
                    <div className="pr-2">
                      <div className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider">
                        Power
                      </div>
                      <div className={`font-mono text-xs sm:text-sm font-black tabular-nums mt-0.5 ${
                        highlightWinners && winners.hp === car.id
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-zinc-900 dark:text-white'
                      }`}>
                        {formatPower(car.hp, unitSystem)}
                      </div>
                    </div>

                    <div className="px-2">
                      <div className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider">
                        0–60
                      </div>
                      <div className={`font-mono text-xs sm:text-sm font-black tabular-nums mt-0.5 ${
                        highlightWinners && winners.acceleration === car.id
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-zinc-900 dark:text-white'
                      }`}>
                        {car.acceleration060}s
                      </div>
                    </div>

                    <div className="pl-2">
                      <div className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-wider">
                        Lap Time
                      </div>
                      <div className={`font-mono text-xs sm:text-sm font-black tabular-nums mt-0.5 truncate ${
                        highlightWinners && winners.lapTime === car.id
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-zinc-900 dark:text-white'
                      }`}>
                        {car.lapTime || 'N/A'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center justify-center min-h-[260px] bg-zinc-50/70 dark:bg-zinc-950/40 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl m-3">
                <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200/70 dark:border-red-900/50 flex items-center justify-center mb-3">
                  <Plus className="w-6 h-6" />
                </div>
                <div className="font-bold text-zinc-800 dark:text-zinc-200 text-sm font-condensed uppercase tracking-wide">
                  Slot 0{idx + 1} Open
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4 mt-1 max-w-[200px]">
                  Add a vehicle to benchmark power, launch, lap times, and market average value.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    id={`select-car-for-slot-${idx}`}
                    onClick={() => onSelectSlotCar(idx)}
                    className="px-3.5 py-2 bg-linear-to-r from-red-600 to-rose-600 text-white rounded-lg text-xs font-bold hover:from-red-500 hover:to-rose-500 shadow-sm shadow-red-600/20 transition-all cursor-pointer"
                  >
                    Choose Vehicle
                  </button>
                  {onOpenAiAddCar && (
                    <button
                      id={`ai-add-car-slot-${idx}`}
                      onClick={() => onOpenAiAddCar(idx)}
                      className="px-3.5 py-2 bg-zinc-950 hover:bg-zinc-800 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                      title="Type a car name to generate with AI and add directly to this slot"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span>AI Add</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {car && (
              <div className="px-4 py-3 bg-zinc-50/70 dark:bg-zinc-950/40 border-t border-zinc-100 dark:border-zinc-800/90 flex gap-2">
                <button
                  id={`change-car-slot-${idx}`}
                  onClick={() => onSelectSlotCar(idx)}
                  className="flex-1 py-2 px-3 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 hover:bg-red-600 hover:text-white hover:border-red-600 dark:hover:bg-red-600 dark:hover:border-red-600 rounded-lg text-xs font-bold transition-all text-center cursor-pointer"
                >
                  Swap Vehicle
                </button>
              </div>
            )}
          </article>
        ))}
      </section>

      {/* Drag Race Simulation Spotlight Mode */}
      {viewMode === 'drag' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <DragRaceSimulation cars={activeCars} unitSystem={unitSystem} />
        </div>
      )}

      {/* Visual Performance Analytics Suite: Lap Times Bar, Radar Profile, Dyno Curves */}
      {viewMode !== 'drag' && activeCars.length > 0 && (
        <PerformanceAnalyticsPanel cars={activeCars} unitSystem={unitSystem} />
      )}

      {/* Interactive Engine & Exhaust RPM Audio Studio */}
      {viewMode !== 'drag' && activeCars.length > 0 && (
        <EngineAudioRevPanel cars={activeCars} />
      )}

      {/* Visual Gauges Mode */}
      {viewMode === 'visual' && activeCars.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xs space-y-6 transition-colors">
          <div className="border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white font-condensed uppercase flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-red-600" />
              Dynamic Performance Visualizer
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Comparative visual scale normalized across all active vehicles.
            </p>
          </div>

          {/* Metric 1: Horsepower (HP) */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-900 dark:text-white">
                <Zap className="w-4 h-4 text-red-600" />
                Horsepower & Output
              </span>
              <span className="font-mono text-zinc-400">Peak {formatPower(maxBenchmarkHp, unitSystem)}</span>
            </div>
            <div className="space-y-2">
              {activeCars.map((car) => {
                const pct = Math.round((car.hp / maxBenchmarkHp) * 100);
                const isWinner = winners.hp === car.id;
                return (
                  <div key={car.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-800 dark:text-zinc-200">{car.make} {car.model}</span>
                      <span className={`font-mono ${isWinner ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {formatPower(car.hp, unitSystem)} {isWinner && highlightWinners && '🏆 Leader'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner ? 'bg-linear-to-r from-red-600 to-red-500 shadow-xs' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metric 2: Power to Weight Ratio */}
          <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-center text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-900 dark:text-white">
                <Scale className="w-4 h-4 text-red-600" />
                Power to Weight Ratio (Agility Score)
              </span>
              <span className="font-mono text-zinc-400">Higher is sharper & faster</span>
            </div>
            <div className="space-y-2">
              {activeCars.map((car) => {
                const pw = calculatePowerToWeight(car, unitSystem);
                const rawRatio = car.hp / car.weight;
                const pct = Math.round((rawRatio / maxBenchmarkPw) * 100);
                const isWinner = winners.powerToWeight === car.id;
                return (
                  <div key={car.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-800 dark:text-zinc-200">{car.make} {car.model}</span>
                      <span className={`font-mono ${isWinner ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {pw.hpPerTon} {pw.unitLabel} ({pw.weightPerHp} {pw.weightUnitLabel}) {isWinner && highlightWinners && '🏆 Best Agility'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner ? 'bg-linear-to-r from-red-600 to-red-500 shadow-xs' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metric 3: Torque */}
          <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-center text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-900 dark:text-white">
                <Activity className="w-4 h-4 text-red-600" />
                Peak Torque
              </span>
              <span className="font-mono text-zinc-400">Max Force Delivery</span>
            </div>
            <div className="space-y-2">
              {activeCars.map((car) => {
                const tq = formatTorque(car.torque, unitSystem);
                const pct = Math.round((car.torque / maxBenchmarkTorque) * 100);
                const isWinner = winners.torque === car.id;
                return (
                  <div key={car.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-800 dark:text-zinc-200">{car.make} {car.model}</span>
                      <span className={`font-mono ${isWinner ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {tq.value} {tq.label} {isWinner && highlightWinners && '🏆 Leader'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner ? 'bg-linear-to-r from-red-600 to-red-500 shadow-xs' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metric 4: Top Speed */}
          <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-center text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-900 dark:text-white">
                <Gauge className="w-4 h-4 text-red-600" />
                Top Speed V-Max
              </span>
              <span className="font-mono text-zinc-400">Straight-line velocity</span>
            </div>
            <div className="space-y-2">
              {activeCars.map((car) => {
                const spd = formatSpeed(car.maxSpeed, unitSystem);
                const pct = Math.round((car.maxSpeed / maxBenchmarkSpeed) * 100);
                const isWinner = winners.maxSpeed === car.id;
                return (
                  <div key={car.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-800 dark:text-zinc-200">{car.make} {car.model}</span>
                      <span className={`font-mono ${isWinner ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {spd.value} {spd.label} {isWinner && highlightWinners && '🏆 Top Speed'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner ? 'bg-linear-to-r from-red-600 to-red-500 shadow-xs' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metric 5: 0-60 MPH Acceleration */}
          <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-center text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-900 dark:text-white">
                <Flame className="w-4 h-4 text-red-600" />
                0-60 MPH (0-100 km/h) Acceleration
              </span>
              <span className="font-mono text-zinc-400">Lower seconds = Faster launch</span>
            </div>
            <div className="space-y-2">
              {activeCars.map((car) => {
                const pct = Math.max(10, Math.round(((5.5 - car.acceleration060) / 4.0) * 100));
                const isWinner = winners.acceleration === car.id;
                return (
                  <div key={car.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-800 dark:text-zinc-200">{car.make} {car.model}</span>
                      <span className={`font-mono ${isWinner ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {car.acceleration060}s {isWinner && highlightWinners && '🚀 Quickest Off The Line'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner ? 'bg-linear-to-r from-red-600 to-red-500 shadow-xs' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metric 6: Nürburgring Nordschleife Lap Time */}
          <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-center text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-900 dark:text-white">
                <Timer className="w-4 h-4 text-red-600" />
                Nürburgring Nordschleife Benchmark Lap Time
              </span>
              <span className="font-mono text-zinc-400">Lower time = Faster track pace</span>
            </div>
            <div className="space-y-2">
              {activeCars.map((car) => {
                const fastestLapSec = Math.min(...activeCars.map(c => c.lapTimeSeconds || 500));
                const pct = car.lapTimeSeconds 
                  ? Math.max(25, Math.round((fastestLapSec / car.lapTimeSeconds) * 100))
                  : 10;
                const isWinner = winners.lapTime === car.id;
                return (
                  <div key={car.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-800 dark:text-zinc-200">{car.make} {car.model}</span>
                      <span className={`font-mono ${isWinner ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {car.lapTime || 'N/A'} {isWinner && highlightWinners && '🏁 🏆 Track Record'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner ? 'bg-linear-to-r from-red-600 to-amber-500 shadow-xs' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metric 7: Aerodynamic Downforce */}
          <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-center text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 text-zinc-900 dark:text-white">
                <Wind className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Peak Aerodynamic Downforce
              </span>
              <span className="font-mono text-zinc-400">Extreme high-speed lateral grip</span>
            </div>
            <div className="space-y-2">
              {activeCars.map((car) => {
                const maxDf = Math.max(1900, ...activeCars.map(c => c.downforce || 0));
                const pct = Math.max(8, Math.round(((car.downforce || 0) / maxDf) * 100));
                const df = formatDownforce(car.downforce, unitSystem, car.downforceSpeedMph);
                const isWinner = winners.downforce === car.id;
                return (
                  <div key={car.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-800 dark:text-zinc-200">{car.make} {car.model}</span>
                      <span className={`font-mono ${isWinner ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {df.value} {df.label} {df.subLabel && <span className="text-zinc-400 text-[11px] font-normal">({df.subLabel})</span>} {isWinner && highlightWinners && '🏆 Aero King'}
                      </span>
                    </div>
                    <div className="h-3.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isWinner ? 'bg-linear-to-r from-blue-600 to-cyan-500 shadow-xs' : 'bg-zinc-400 dark:bg-zinc-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Full Spec Matrix Table */}
      {viewMode === 'table' && (
        <div className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors">
          <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-transparent" />
          <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-black italic text-lg text-zinc-900 dark:text-white uppercase font-condensed tracking-wide flex items-center gap-2">
                <TableProperties className="w-4 h-4 text-red-600" />
                Deep Technical Specifications &amp; Benchmark Analysis
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Side-by-side comparison across engine, dynamics, chassis, speed, and market average economics.
              </p>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-auto">
              {highlightWinners && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400 hidden md:inline-block">
                  Highlighted = Category Leader
                </span>
              )}
              {/* Sideways Table Scroll Buttons */}
              <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg p-1 shadow-2xs">
                <button
                  id="table-scroll-left-btn"
                  onClick={() => scrollTable('left')}
                  className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
                  title="Scroll table left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[10px] uppercase font-bold text-zinc-400 px-1 select-none">Sideways</span>
                <button
                  id="table-scroll-right-btn"
                  onClick={() => scrollTable('right')}
                  className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-600 transition-colors cursor-pointer"
                  title="Scroll table right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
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
                  <th className="p-4 text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider w-56 shrink-0 sticky left-0 bg-white dark:bg-zinc-900 z-20 shadow-xs border-r border-zinc-200 dark:border-zinc-800">
                    Specification
                  </th>
                  {selectedCars.map((car, idx) => (
                    <th key={idx} className="p-4 text-xs font-bold text-zinc-900 dark:text-white uppercase border-l border-zinc-100 dark:border-zinc-800 min-w-[200px]">
                      {car ? (
                        <div>
                          <span className="text-red-600 dark:text-red-400">{car.make}</span> {car.model}
                        </div>
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-600 italic">Slot {idx + 1} Empty</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
                {/* SECTION 1: CORE ESSENTIALS */}
                <tr className="bg-red-50/40 dark:bg-red-950/20">
                  <td colSpan={selectedCars.length + 1} className="py-2.5 px-4 text-xs font-extrabold text-red-700 dark:text-red-400 uppercase tracking-wider">
                    Core Performance Metrics (Primary Benchmark)
                  </td>
                </tr>

                {/* 1. PRICE */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <div>
                      <div>Market Avg. Price</div>
                      <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">2025/2026 median street value</div>
                    </div>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const isWinner = winners.price === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-emerald-50/50 dark:bg-emerald-950/30 font-bold' : ''
                      }`}>
                        <div className="font-mono text-base font-bold tabular-nums text-zinc-900 dark:text-white">
                          {formatPrice(car.price)}
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> Lowest Market Avg
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 2. HORSEPOWER (HP / Output) */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <span>Horsepower & Output</span>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const isWinner = winners.hp === car.id;
                    const pwr = formatPower(car.hp, unitSystem);
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                          {pwr}
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> Most Powerful
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 3. TORQUE */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <span>Torque</span>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const tq = formatTorque(car.torque, unitSystem);
                    const isWinner = winners.torque === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                          {tq.value} <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">{tq.label}</span>
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> Highest Torque
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 4. MAX SPEED */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <span>Max Speed</span>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const spd = formatSpeed(car.maxSpeed, unitSystem);
                    const isWinner = winners.maxSpeed === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                          {spd.value} <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">{spd.label}</span>
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> Fastest Top Speed
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 5. WEIGHT */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <Scale className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <span>Curb Weight</span>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const wt = formatWeight(car.weight, unitSystem);
                    const isWinner = winners.weight === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                          {wt.value} <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">{wt.label}</span>
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> Lightest Curb Weight
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 6. POWER TO WEIGHT RATIO */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors bg-red-50/20 dark:bg-red-950/10">
                  <td className="p-4 font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <Flame className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <div>
                      <div>Power to Weight Ratio</div>
                      <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Output per weight unit</div>
                    </div>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const pw = calculatePowerToWeight(car, unitSystem);
                    const isWinner = winners.powerToWeight === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-red-100/50 dark:bg-red-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-black ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                          {pw.hpPerTon} <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{pw.unitLabel}</span>
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                          {pw.weightPerHp} {pw.weightUnitLabel}
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-1 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded border border-red-200 dark:border-red-800">
                            <Trophy className="w-3 h-3" /> Best Power-to-Weight
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* SECTION 2: ACCELERATION & CHASSIS DYNAMICS */}
                <tr className="bg-zinc-100/70 dark:bg-zinc-800/60">
                  <td colSpan={selectedCars.length + 1} className="py-2.5 px-4 text-xs font-extrabold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Acceleration & Track Dynamics
                  </td>
                </tr>

                {/* 0-60 MPH */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">0-60 MPH (0-100 km/h)</td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const isWinner = winners.acceleration === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                      }`}>
                        <span className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                          {car.acceleration060}s
                        </span>
                        {highlightWinners && isWinner && (
                          <span className="block text-[11px] text-red-600 dark:text-red-400 font-bold">Quickest Launch</span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 1/4 Mile Time */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">1/4 Mile (Dragstrip)</td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    return (
                      <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 font-mono text-zinc-900 dark:text-white">
                        {car.quarterMile}s
                      </td>
                    );
                  })}
                </tr>

                {/* 60-0 Braking */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">60-0 MPH Braking Distance</td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const bk = formatBraking(car.brakingDistance600, unitSystem);
                    const isWinner = winners.braking === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-red-50/50 dark:bg-red-950/30 font-bold' : ''
                      }`}>
                        <span className="font-mono text-zinc-900 dark:text-white">
                          {bk.value} {bk.label}
                        </span>
                        {highlightWinners && isWinner && (
                          <span className="block text-[11px] text-red-600 dark:text-red-400 font-bold">Shortest Stopping Distance</span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Nürburgring Lap Time */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors bg-amber-50/20 dark:bg-amber-950/10">
                  <td className="p-4 font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <Timer className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <div>
                      <div>Nürburgring Nordschleife Lap Time</div>
                      <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Benchmark 20.8 km track time</div>
                    </div>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const isWinner = winners.lapTime === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-amber-100/50 dark:bg-amber-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-black ${isWinner && highlightWinners ? 'text-red-600 dark:text-red-400' : 'text-zinc-900 dark:text-white'}`}>
                          {car.lapTime || 'N/A'}
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 mt-0.5 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded border border-red-200 dark:border-red-800">
                            <Trophy className="w-3 h-3" /> Fastest Lap Record
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Aerodynamic Downforce */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors bg-blue-50/20 dark:bg-blue-950/10">
                  <td className="p-4 font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <Wind className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div>
                      <div>Aerodynamic Downforce</div>
                      <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Peak downforce at rated speed</div>
                    </div>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const df = formatDownforce(car.downforce, unitSystem, car.downforceSpeedMph);
                    const isWinner = winners.downforce === car.id;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-blue-100/40 dark:bg-blue-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-black ${isWinner && highlightWinners ? 'text-blue-700 dark:text-blue-400' : 'text-zinc-900 dark:text-white'}`}>
                          {df.value} <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{df.label}</span>
                        </div>
                        {df.subLabel && (
                          <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                            {df.subLabel}
                          </div>
                        )}
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 dark:text-blue-400 mt-1 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                            <Trophy className="w-3 h-3" /> Maximum Aero Grip
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* SECTION 3: DRIVETRAIN & POWERTRAIN SPECS */}
                <tr className="bg-zinc-100/70 dark:bg-zinc-800/60">
                  <td colSpan={selectedCars.length + 1} className="py-2.5 px-4 text-xs font-extrabold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                    Powertrain & Mechanical Engineering
                  </td>
                </tr>

                {/* Engine */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Engine / Powertrain</td>
                  {selectedCars.map((car, idx) => (
                    <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 font-medium">
                      {car ? car.engine : '-'}
                    </td>
                  ))}
                </tr>

                {/* Drivetrain */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Drivetrain</td>
                  {selectedCars.map((car, idx) => (
                    <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800">
                      {car ? (
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                          {car.drivetrain}
                        </span>
                      ) : '-'}
                    </td>
                  ))}
                </tr>

                {/* Transmission */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Transmission</td>
                  {selectedCars.map((car, idx) => (
                    <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200">
                      {car ? car.transmission : '-'}
                    </td>
                  ))}
                </tr>

                {/* Fuel Economy / Range */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Fuel Economy / Range</td>
                  {selectedCars.map((car, idx) => (
                    <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs font-mono text-zinc-800 dark:text-zinc-200">
                      {car ? car.fuelEconomy : '-'}
                    </td>
                  ))}
                </tr>

                {/* Cargo Volume */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Cargo Volume</td>
                  {selectedCars.map((car, idx) => (
                    <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs font-mono text-zinc-800 dark:text-zinc-200">
                      {car ? (unitSystem === 'metric' ? `${Math.round(car.cargoCapacity * 28.317)} L` : `${car.cargoCapacity} cu ft`) : '-'}
                    </td>
                  ))}
                </tr>

                {/* SECTION 4: OWNERSHIP, YEARLY MAINTENANCE & TRACK RUNNING COSTS */}
                <tr className="bg-emerald-50/40 dark:bg-emerald-950/20">
                  <td colSpan={selectedCars.length + 1} className="py-2.5 px-4 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    Ownership Economics &amp; Yearly Maintenance
                  </td>
                </tr>

                {/* Cost per Horsepower ($/HP) */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div>Cost per Horsepower ($/HP)</div>
                      <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Market avg. price divided by peak HP</div>
                    </div>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const costs = calculateOwnershipCosts(car);
                    const isWinner = ownershipWinners.bestCostPerHpId === car.id && activeCars.length > 1;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-emerald-50/50 dark:bg-emerald-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-900 dark:text-white'}`}>
                          {formatPrice(costs.costPerHp)}/HP
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> Best Power Value
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Estimated Yearly Maintenance */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">
                    <div>Est. Yearly Maintenance</div>
                    <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Annual service, street tires, brakes &amp; reserve</div>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const costs = calculateOwnershipCosts(car);
                    const isWinner = ownershipWinners.lowestYearlyMaintenanceId === car.id && activeCars.length > 1;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-emerald-50/50 dark:bg-emerald-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-900 dark:text-white'}`}>
                          {formatPrice(costs.yearlyMaintenanceTotal)}/yr
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                          5-yr est: {formatPrice(costs.fiveYearMaintenance)}
                        </div>
                        {highlightWinners && isWinner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                            <Trophy className="w-3 h-3" /> Lowest Yearly Upkeep
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Estimated Single Track-Day Running Cost */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">
                    <div>Est. Track-Day Cost</div>
                    <div className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">Per circuit day (tires, brakes, fuel &amp; entry)</div>
                  </td>
                  {selectedCars.map((car, idx) => {
                    if (!car) return <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600">-</td>;
                    const costs = calculateOwnershipCosts(car);
                    const isWinner = ownershipWinners.lowestTrackDayCostId === car.id && activeCars.length > 1;
                    return (
                      <td key={idx} className={`p-4 border-l border-zinc-100 dark:border-zinc-800 ${
                        highlightWinners && isWinner ? 'bg-emerald-50/50 dark:bg-emerald-950/30 font-bold' : ''
                      }`}>
                        <div className={`font-mono text-base font-bold ${isWinner && highlightWinners ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-900 dark:text-white'}`}>
                          {formatPrice(costs.singleTrackDayCost)}/day
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                          {costs.maintenanceTier} tier
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Warranty */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Warranty Protection</td>
                  {selectedCars.map((car, idx) => (
                    <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200">
                      {car ? car.warranty : '-'}
                    </td>
                  ))}
                </tr>

                {/* Description */}
                <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/60 transition-colors bg-zinc-50/40 dark:bg-zinc-900/40">
                  <td className="p-4 font-semibold text-zinc-700 dark:text-zinc-300">Vehicle Profile</td>
                  {selectedCars.map((car, idx) => (
                    <td key={idx} className="p-4 border-l border-zinc-100 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 italic">
                      {car ? car.description : '-'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Yearly Maintenance, $/HP & Track-Day Running Cost Visual Breakdown */}
      {viewMode !== 'drag' && activeCars.length > 0 && (
        <OwnershipCostPanel cars={activeCars} />
      )}

      {/* Quarter-Mile Drag Race Simulation Arena */}
      {viewMode !== 'drag' && activeCars.length >= 2 && (
        <DragRaceSimulation cars={activeCars} unitSystem={unitSystem} />
      )}

      {/* Head-to-head delta summary if exactly 2 cars are selected */}
      {activeCars.length === 2 && (
        <div className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors">
          <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-transparent" />
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <Flame className="w-5 h-5 text-red-600 dark:text-red-400" />
              <h3 className="font-black italic text-lg text-zinc-900 dark:text-white font-condensed uppercase tracking-wide">
                Direct Delta Battle: {activeCars[0].model} vs {activeCars[1].model}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="apex-card-lift p-4 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/60 border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/40">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Power Differential</div>
                <div className="text-xl font-black font-mono tabular-nums text-zinc-900 dark:text-white mt-1">
                  {unitSystem === 'metric' 
                    ? `${Math.abs(activeCars[0].hp - activeCars[1].hp)} HP (${Math.round(Math.abs(activeCars[0].hp - activeCars[1].hp) * 0.7457)} kW)`
                    : `${Math.abs(activeCars[0].hp - activeCars[1].hp)} HP`}
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  {activeCars[0].hp > activeCars[1].hp 
                    ? `${activeCars[0].model} produces +${activeCars[0].hp - activeCars[1].hp} HP more.`
                    : `${activeCars[1].model} produces +${activeCars[1].hp - activeCars[0].hp} HP more.`}
                </p>
              </div>

              <div className="apex-card-lift p-4 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/60 border border-zinc-200/90 dark:border-zinc-800 hover:border-red-500/40">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Weight Advantage</div>
                <div className="text-xl font-black font-mono tabular-nums text-zinc-900 dark:text-white mt-1">
                  {unitSystem === 'metric'
                    ? `${Math.round(Math.abs(activeCars[0].weight - activeCars[1].weight) * 0.453592)} kg`
                    : `${Math.abs(activeCars[0].weight - activeCars[1].weight)} lbs`}
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  {activeCars[0].weight < activeCars[1].weight
                    ? `${activeCars[0].model} is ${unitSystem === 'metric' ? `${Math.round((activeCars[1].weight - activeCars[0].weight) * 0.453592)} kg` : `${activeCars[1].weight - activeCars[0].weight} lbs`} lighter.`
                    : `${activeCars[1].model} is ${unitSystem === 'metric' ? `${Math.round((activeCars[0].weight - activeCars[1].weight) * 0.453592)} kg` : `${activeCars[0].weight - activeCars[1].weight} lbs`} lighter.`}
                </p>
              </div>

              <div className="apex-card-lift p-4 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/60 border border-zinc-200/90 dark:border-zinc-800 hover:border-blue-500/40">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Downforce Grip Margin</div>
                {(() => {
                  const diffLbs = Math.abs((activeCars[0].downforce || 0) - (activeCars[1].downforce || 0));
                  const diffKg = Math.round(diffLbs * 0.453592);
                  const isCar0More = (activeCars[0].downforce || 0) >= (activeCars[1].downforce || 0);
                  const aeroLeader = isCar0More ? activeCars[0] : activeCars[1];
                  return (
                    <div>
                      <div className="text-xl font-black font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                        {unitSystem === 'metric' ? `+${diffKg} kg` : `+${diffLbs} lbs`}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                        {diffLbs === 0 
                          ? 'Identical aerodynamic downforce profiles.' 
                          : `${aeroLeader.model} generates +${unitSystem === 'metric' ? `${diffKg} kg` : `${diffLbs} lbs`} more high-speed aero grip.`}
                      </p>
                    </div>
                  );
                })()}
              </div>

              <div className="apex-card-lift p-4 rounded-xl bg-zinc-50/80 dark:bg-zinc-950/60 border border-zinc-200/90 dark:border-zinc-800 hover:border-emerald-500/40">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Market Avg Gap</div>
                <div className="text-xl font-black font-mono tabular-nums text-zinc-900 dark:text-white mt-1">
                  {formatPrice(Math.abs(activeCars[0].price - activeCars[1].price))}
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  {activeCars[0].price < activeCars[1].price
                    ? `${activeCars[0].model} averages ${formatPrice(activeCars[1].price - activeCars[0].price)} less.`
                    : `${activeCars[1].model} averages ${formatPrice(activeCars[0].price - activeCars[1].price)} less.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

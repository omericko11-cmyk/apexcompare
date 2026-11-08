import React, { useState } from 'react';
import { Car, UnitSystem } from '../types';
import { Search, X, Gauge, Zap, Plus, Sparkles } from 'lucide-react';
import { formatPrice, calculatePowerToWeight, formatPower, formatDownforce } from '../utils/calculations';

interface CarSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  cars: Car[];
  onSelectCar: (car: Car) => void;
  currentCarIds: string[];
  unitSystem: UnitSystem;
  onOpenAddCustomCar: () => void;
  onOpenAiAddCar?: () => void;
}

export const CarSelectorModal: React.FC<CarSelectorModalProps> = ({
  isOpen,
  onClose,
  cars,
  onSelectCar,
  currentCarIds,
  unitSystem,
  onOpenAddCustomCar,
  onOpenAiAddCar
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  if (!isOpen) return null;

  const categories = ['All', 'Supercar', 'Sports Car', 'Track Special', 'Muscle', 'Hot Hatch', 'Electric/EV', 'Performance Sedan'];

  const filteredCars = cars.filter(car => {
    const matchesSearch = 
      `${car.year} ${car.make} ${car.model} ${car.trim}`.toLowerCase().includes(search.toLowerCase()) ||
      car.engine.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === 'All' || car.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="car-selector-modal"
        className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border border-red-100 dark:border-zinc-800 overflow-hidden text-zinc-900 dark:text-zinc-100 transition-colors"
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 bg-linear-to-r from-red-600 to-red-700 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white">
                Vehicle Roster
              </span>
              <span className="text-xs text-red-100 font-mono">
                {filteredCars.length} models available
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight mt-1 text-white font-condensed uppercase">
              Select Car to Compare
            </h2>
          </div>
          <button
            id="close-car-selector-btn"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Filter and Search Bar */}
        <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="car-search-input"
              type="text"
              placeholder="Search make, model, engine..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-zinc-800 dark:text-white border border-zinc-300 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 shadow-xs"
            />
          </div>

          {/* Categories */}
          <div className="flex gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {onOpenAiAddCar && (
              <button
                id="car-selector-ai-add-btn"
                onClick={() => {
                  onClose();
                  onOpenAiAddCar();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-linear-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white rounded-lg shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer border border-amber-400/30"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                AI Add Car
              </button>
            )}

            <button
              id="open-add-custom-car-btn"
              onClick={() => {
                onClose();
                onOpenAddCustomCar();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg hover:bg-red-100 dark:hover:bg-red-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Custom Car
            </button>
          </div>
        </div>

        {/* Cars Grid */}
        <div className="p-6 overflow-y-auto max-h-[60vh] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCars.map((car) => {
            const isAlreadySelected = currentCarIds.includes(car.id);
            const pw = calculatePowerToWeight(car, unitSystem);
            const df = formatDownforce(car.downforce, unitSystem);

            return (
              <div
                key={car.id}
                id={`car-card-${car.id}`}
                className={`group relative rounded-xl border p-4 transition-all duration-200 flex flex-col justify-between ${
                  isAlreadySelected
                    ? 'bg-red-50/50 dark:bg-red-950/30 border-red-300 dark:border-red-800 ring-2 ring-red-500/20'
                    : 'bg-white dark:bg-zinc-800/80 border-zinc-200 dark:border-zinc-700 hover:border-red-400 dark:hover:border-red-500 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="relative aspect-video rounded-lg overflow-hidden mb-3 bg-zinc-100 dark:bg-zinc-800">
                    <img
                      src={car.imageUrl}
                      alt={`${car.make} ${car.model}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                    <div className="absolute top-2 right-2 bg-zinc-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {car.category}
                    </div>
                    {car.badge && (
                      <div className="absolute bottom-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
                        {car.badge}
                      </div>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider">
                      {car.make}
                    </span>
                    <span className="text-sm font-bold text-zinc-900 dark:text-white font-mono">
                      {formatPrice(car.price)}
                    </span>
                  </div>

                  <h3 className="font-bold text-zinc-900 dark:text-white text-base leading-tight mt-0.5 font-condensed">
                    {car.year} {car.model}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mb-3">
                    {car.trim}
                  </p>

                  {/* Micro Specs */}
                  <div className="grid grid-cols-3 gap-2 py-2 px-2.5 bg-zinc-50 dark:bg-zinc-900/70 rounded-lg border border-zinc-100 dark:border-zinc-800 text-center text-xs">
                    <div>
                      <div className="text-[10px] text-zinc-400 uppercase font-semibold">Power</div>
                      <div className="font-bold text-red-600 dark:text-red-400 font-mono text-[11px] truncate">
                        {formatPower(car.hp, unitSystem)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-400 uppercase font-semibold">0-60 / 100</div>
                      <div className="font-bold text-zinc-800 dark:text-zinc-200 font-mono">{car.acceleration060}s</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-400 uppercase font-semibold">P/W Ratio</div>
                      <div className="font-bold text-zinc-800 dark:text-zinc-200 font-mono text-[11px]">{pw.hpPerTon}</div>
                    </div>
                  </div>

                  {/* Track Lap Time & Aero Metrics */}
                  <div className="grid grid-cols-2 gap-2 mt-2 py-1.5 px-2.5 bg-zinc-50/70 dark:bg-zinc-900/60 rounded-lg border border-zinc-100 dark:border-zinc-800 text-xs">
                    <div>
                      <div className="text-[9px] text-zinc-400 uppercase font-bold">Nürburgring Lap</div>
                      <div className="font-mono font-bold text-zinc-800 dark:text-zinc-200 text-[11px]">{car.lapTime || 'N/A'}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-zinc-400 uppercase font-bold">Downforce</div>
                      <div className="font-mono font-bold text-blue-600 dark:text-blue-400 text-[11px]">
                        {car.downforce ? `${df.value} ${df.label}` : 'Street Aero'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    id={`select-car-${car.id}`}
                    onClick={() => {
                      onSelectCar(car);
                      onClose();
                    }}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isAlreadySelected
                        ? 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-600'
                        : 'bg-red-600 text-white hover:bg-red-700 shadow-xs'
                    }`}
                  >
                    {isAlreadySelected ? 'Already Added (Swap Slot)' : 'Select Car for Comparison'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

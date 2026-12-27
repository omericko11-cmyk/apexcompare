import React, { useState } from 'react';
import { CarPart } from '../types';
import { Search, X, Star, ShieldCheck, Plus } from 'lucide-react';
import { formatPrice } from '../utils/calculations';
import { getAccuratePartImage } from '../utils/partImages';

interface PartSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  parts: CarPart[];
  onSelectPart: (part: CarPart) => void;
  currentPartIds: string[];
  onOpenAddCustomPart: () => void;
}

export const PartSelectorModal: React.FC<PartSelectorModalProps> = ({
  isOpen,
  onClose,
  parts,
  onSelectPart,
  currentPartIds,
  onOpenAddCustomPart
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  if (!isOpen) return null;

  const categories = [
    'All',
    'Brakes & Rotors',
    'Turbos & Superchargers',
    'Suspension & Coilovers',
    'Exhaust Systems',
    'Performance Tires',
    'Cold Air Intake',
    'ECU Tuning & Electronics'
  ];

  const filteredParts = parts.filter(part => {
    const matchesSearch = 
      `${part.brand} ${part.name} ${part.buildMaterial} ${part.partNumber}`.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === 'All' || part.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="part-selector-modal"
        className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border border-red-100 dark:border-zinc-800 overflow-hidden text-zinc-900 dark:text-zinc-100 transition-colors"
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 bg-linear-to-r from-red-600 to-red-700 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white">
                Aftermarket Catalog
              </span>
              <span className="text-xs text-red-100 font-mono">
                {filteredParts.length} components available
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight mt-1 text-white font-condensed uppercase">
              Select Performance Part to Compare
            </h2>
          </div>
          <button
            id="close-part-selector-btn"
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
              id="part-search-input"
              type="text"
              placeholder="Search brand, part name, material..."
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

          <button
            id="open-add-custom-part-btn"
            onClick={() => {
              onClose();
              onOpenAddCustomPart();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg hover:bg-red-100 dark:hover:bg-red-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Custom Part
          </button>
        </div>

        {/* Parts Grid */}
        <div className="p-6 overflow-y-auto max-h-[60vh] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredParts.map((part) => {
            const isAlreadySelected = currentPartIds.includes(part.id);

            return (
              <div
                key={part.id}
                id={`part-card-${part.id}`}
                className={`group relative rounded-xl border p-4 transition-all duration-200 flex flex-col justify-between ${
                  isAlreadySelected
                    ? 'bg-red-50/50 dark:bg-red-950/30 border-red-300 dark:border-red-800 ring-2 ring-red-500/20'
                    : 'bg-white dark:bg-zinc-800/80 border-zinc-200 dark:border-zinc-700 hover:border-red-400 dark:hover:border-red-500 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden mb-3 bg-zinc-950">
                    <img
                      src={part.imageUrl || getAccuratePartImage(part.category, part.name)}
                      alt={part.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const fallback = getAccuratePartImage(part.category, part.name);
                        if (e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                    />
                    <div className="absolute top-2 right-2 bg-zinc-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {part.category}
                    </div>
                    <div className="absolute bottom-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      QS: {part.qualityScore}/100
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider">
                      {part.brand}
                    </span>
                    <span className="text-sm font-bold text-zinc-900 dark:text-white font-mono">
                      {formatPrice(part.price)}
                    </span>
                  </div>

                  <h3 className="font-bold text-zinc-900 dark:text-white text-sm leading-snug mt-0.5 line-clamp-2">
                    {part.name}
                  </h3>

                  {/* Ratings & Metrics summary */}
                  <div className="mt-2.5 flex items-center justify-between text-xs py-1.5 px-2 bg-zinc-50 dark:bg-zinc-900/70 rounded-lg border border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span className="font-bold text-zinc-900 dark:text-white font-mono">{part.overallRating}</span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">({part.reviewCount})</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                        {part.verifiedBuyerScore}% rec.
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">Material:</span> {part.buildMaterial}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    id={`select-part-${part.id}`}
                    onClick={() => {
                      onSelectPart(part);
                      onClose();
                    }}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isAlreadySelected
                        ? 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-zinc-600'
                        : 'bg-red-600 text-white hover:bg-red-700 shadow-xs'
                    }`}
                  >
                    {isAlreadySelected ? 'Already Added' : 'Compare This Part'}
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

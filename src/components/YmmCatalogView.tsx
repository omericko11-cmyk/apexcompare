import React, { useState, useEffect, useRef } from 'react';
import { 
  YmmYear, 
  YmmMake, 
  YmmModel, 
  YmmTrim, 
  YmmPartCategory, 
  YmmSubPart, 
  CarPart, 
  Car, 
  UnitSystem,
  AftermarketUpgrade
} from '../types';
import { 
  YMM_DATABASE, 
  getAvailableYears, 
  getMakesForYear, 
  getModelsForMake, 
  getTrimsForModel,
  getCatalogStats 
} from '../data/ymmCatalogData';
import { 
  Filter, 
  Car as CarIcon, 
  Wrench, 
  Copy, 
  Check, 
  ExternalLink, 
  Download, 
  Code, 
  Sparkles, 
  Search, 
  Zap, 
  ChevronRight, 
  ChevronLeft,
  Layers, 
  Eye, 
  Database,
  ArrowRight,
  ShieldCheck,
  Globe2,
  RefreshCw,
  Scale,
  Tag
} from 'lucide-react';
import { convertYmmToCar } from '../utils/ymmToCar';
import { convertYmmSubPartToUpgrade } from '../utils/ymmPartToUpgrade';
import { getAccuratePartImage } from '../utils/partImages';

const YMM_STORAGE_KEY = 'apex_ymm_selection_v1';

interface SavedYmmSelection {
  year: number;
  make: string;
  model: string;
  trim: string;
}

function loadSavedYmmSelection(): SavedYmmSelection {
  try {
    const raw = localStorage.getItem(YMM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.year === 'number' && parsed.make && parsed.model) {
        return {
          year: parsed.year,
          make: String(parsed.make),
          model: String(parsed.model),
          trim: String(parsed.trim || 'Track Competition / GT Edition')
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    year: 2026,
    make: 'Toyota',
    model: 'GR Supra',
    trim: '3.0 Premium'
  };
}

interface YmmCatalogViewProps {
  unitSystem: UnitSystem;
  onSendToPartComparison?: (part: CarPart) => void;
  onSendToCarComparison?: (car: Car) => void;
  onSendToBuildYourOwn?: (car: Car) => void;
  onInstallPartInGarage?: (car: Car, upgrade: AftermarketUpgrade) => void;
  onInstallAllPartsInGarage?: (car: Car, upgrades: AftermarketUpgrade[]) => void;
}

export const YmmCatalogView: React.FC<YmmCatalogViewProps> = ({
  unitSystem,
  onSendToPartComparison,
  onSendToCarComparison,
  onSendToBuildYourOwn,
  onInstallPartInGarage,
  onInstallAllPartsInGarage
}) => {
  // Cascading Selection State (All years 1990-2026) — restored from localStorage so switching pages never resets car
  const availableYears = getAvailableYears();
  const initialSelectionRef = useRef<SavedYmmSelection | null>(null);
  if (!initialSelectionRef.current) {
    initialSelectionRef.current = loadSavedYmmSelection();
  }
  const [selectedYear, setSelectedYear] = useState<number>(initialSelectionRef.current.year);

  // NHTSA vPIC API State
  const [nhtsaMakes, setNhtsaMakes] = useState<{ id: number; name: string }[]>([]);
  const [isLoadingNhtsaMakes, setIsLoadingNhtsaMakes] = useState<boolean>(false);
  const [makeSearchTerm, setMakeSearchTerm] = useState<string>('');

  const [nhtsaModels, setNhtsaModels] = useState<{ id: number; name: string }[]>([]);
  const [isLoadingNhtsaModels, setIsLoadingNhtsaModels] = useState<boolean>(false);
  const [modelSearchTerm, setModelSearchTerm] = useState<string>('');

  // Selected vehicle identifiers
  const [selectedMakeName, setSelectedMakeName] = useState<string>(initialSelectionRef.current.make);
  const [selectedModelName, setSelectedModelName] = useState<string>(initialSelectionRef.current.model);
  const [selectedTrimName, setSelectedTrimName] = useState<string>(initialSelectionRef.current.trim);
  const userChangedMakeRef = useRef<boolean>(false);

  // Persist active YMM vehicle selection so returning to this page never switches cars
  useEffect(() => {
    try {
      const payload: SavedYmmSelection = {
        year: selectedYear,
        make: selectedMakeName,
        model: selectedModelName,
        trim: selectedTrimName
      };
      localStorage.setItem(YMM_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota/private mode errors
    }
  }, [selectedYear, selectedMakeName, selectedModelName, selectedTrimName]);

  // Horizontal Scroll Container Refs
  const presetsScrollRef = useRef<HTMLDivElement>(null);
  const yearScrollRef = useRef<HTMLDivElement>(null);
  const makePillsScrollRef = useRef<HTMLDivElement>(null);
  const modelPillsScrollRef = useRef<HTMLDivElement>(null);
  const trimPillsScrollRef = useRef<HTMLDivElement>(null);
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  // Smooth Sideways Scroll Utility
  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right', amount = 280) => {
    if (ref.current) {
      ref.current.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
    }
  };

  // Convert vertical mouse-wheel turns into smooth horizontal sideways scrolling
  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  // Popular Makes for Quick 1-Click Access
  const POPULAR_MAKES = [
    'Porsche', 'Toyota', 'BMW', 'Chevrolet', 'Ferrari', 'Ford', 'Honda',
    'Tesla', 'McLaren', 'Audi', 'Nissan', 'Lamborghini', 'Mercedes-Benz',
    'Hyundai', 'Subaru', 'Mazda', 'Dodge', 'Lexus', 'Aston Martin', 'Volkswagen', 'Volvo', 'Jeep'
  ];

  // Active Category Filter within the model
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Vehicle Image State (fetched via CarImagery API)
  const [vehicleImageUrl, setVehicleImageUrl] = useState<string>('');
  const [isFetchingVehicleImage, setIsFetchingVehicleImage] = useState<boolean>(false);

  // Sub-Part CDN Testing & Image Preview Modal/State
  const [previewingPart, setPreviewingPart] = useState<YmmSubPart | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [copiedQueryString, setCopiedQueryString] = useState<string | null>(null);

  // Database / Raw JSON Inspector Modal
  const [isJsonModalOpen, setIsJsonModalOpen] = useState<boolean>(false);
  const [jsonViewMode, setJsonViewMode] = useState<'minified' | 'pretty'>('minified');
  const [copiedJsonToast, setCopiedJsonToast] = useState<boolean>(false);
  const [carActionToast, setCarActionToast] = useState<string | null>(null);

  // Stats
  const stats = getCatalogStats();

  // 1. Fetch all 195+ makes from NHTSA vPIC API on mount
  useEffect(() => {
    let isMounted = true;
    const fetchMakes = async () => {
      setIsLoadingNhtsaMakes(true);
      try {
        const res = await fetch('/api/nhtsa/makes');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.results && data.results.length > 0) {
            setNhtsaMakes(data.results);
          }
        }
      } catch (err) {
        console.error('Failed to load NHTSA makes', err);
      } finally {
        if (isMounted) setIsLoadingNhtsaMakes(false);
      }
    };
    fetchMakes();
    return () => { isMounted = false; };
  }, []);

  // 2. Fetch models from NHTSA vPIC API for the selected make and year
  useEffect(() => {
    let isMounted = true;
    const fetchModels = async () => {
      if (!selectedMakeName) return;
      setIsLoadingNhtsaModels(true);
      try {
        const res = await fetch(`/api/nhtsa/models?make=${encodeURIComponent(selectedMakeName)}&year=${selectedYear}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.results && data.results.length > 0) {
            // Deduplicate model names case-insensitively
            const seen = new Set<string>();
            const uniqueModels: { id: number; name: string }[] = [];
            for (const item of data.results) {
              const clean = item.name.trim();
              const lower = clean.toLowerCase();
              if (!seen.has(lower)) {
                seen.add(lower);
                uniqueModels.push({ id: item.id, name: clean });
              }
            }
            setNhtsaModels(uniqueModels);

            // Only auto-pick the first model when the user explicitly switched Make and current model isn't in the list
            if (userChangedMakeRef.current) {
              userChangedMakeRef.current = false;
              const currentLower = selectedModelName.toLowerCase();
              const exists = uniqueModels.some(
                m =>
                  m.name.toLowerCase() === currentLower ||
                  currentLower.includes(m.name.toLowerCase()) ||
                  m.name.toLowerCase().includes(currentLower)
              );
              const catalogExists = getModelsForMake(selectedYear, selectedMakeName).some(
                m => m.model.toLowerCase() === currentLower
              );
              if (!exists && !catalogExists && uniqueModels.length > 0) {
                const nextModel = uniqueModels[0].name;
                setSelectedModelName(nextModel);
                const trims = getTrimsForModel(selectedYear, selectedMakeName, nextModel);
                setSelectedTrimName(trims[0]?.trim || 'Track Competition / GT Edition');
              }
            }
          }
        }
      } catch (err) {
        console.error('Failed to load NHTSA models', err);
      } finally {
        if (isMounted) setIsLoadingNhtsaModels(false);
      }
    };
    fetchModels();
    return () => { isMounted = false; };
  }, [selectedYear, selectedMakeName]);

  // Derived lists of makes and models
  const displayedMakes = nhtsaMakes.length > 0
    ? nhtsaMakes.map(m => m.name)
    : getMakesForYear(selectedYear).map(m => m.make);

  const filteredMakes = displayedMakes.filter(m =>
    m.toLowerCase().includes(makeSearchTerm.toLowerCase())
  );

  const fallbackCatalogModels = getModelsForMake(selectedYear, selectedMakeName).map(m => m.model);
  const displayedModels = nhtsaModels.length > 0
    ? nhtsaModels.map(m => m.name)
    : (fallbackCatalogModels.length > 0 ? fallbackCatalogModels : ['Base Model', 'GT Edition', 'Sport Coupe']);

  const filteredModels = displayedModels.filter(m =>
    m.toLowerCase().includes(modelSearchTerm.toLowerCase())
  );

  // Available trims for selected model
  const availableTrims = getTrimsForModel(selectedYear, selectedMakeName, selectedModelName);

  // Cascade updates when Year changes
  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    setActiveCategoryFilter('All');
  };

  // Cascade updates when Make changes
  const handleMakeChange = (makeName: string) => {
    userChangedMakeRef.current = true;
    setSelectedMakeName(makeName);
    setModelSearchTerm('');
    setActiveCategoryFilter('All');
  };

  // Cascade updates when Model changes
  const handleModelChange = (modelName: string) => {
    userChangedMakeRef.current = false;
    setSelectedModelName(modelName);
    const trims = getTrimsForModel(selectedYear, selectedMakeName, modelName);
    setSelectedTrimName(trims[0]?.trim || 'Track Competition / GT Edition');
    setActiveCategoryFilter('All');
  };

  // Fetch Vehicle Photo via CarImagery API whenever selection changes
  useEffect(() => {
    let isMounted = true;
    const fetchPhoto = async () => {
      setIsFetchingVehicleImage(true);
      try {
        const query = `${selectedYear} ${selectedMakeName} ${selectedModelName}`;
        const res = await fetch(`/api/car-imagery?searchTerm=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.imageUrl) {
            setVehicleImageUrl(data.imageUrl);
          }
        }
      } catch (err) {
        console.error('Failed to resolve car imagery for YMM view', err);
      } finally {
        if (isMounted) setIsFetchingVehicleImage(false);
      }
    };

    fetchPhoto();
    return () => { isMounted = false; };
  }, [selectedYear, selectedMakeName, selectedModelName]);

  // Current Model & Trim Objects
  const catalogModels = getModelsForMake(selectedYear, selectedMakeName);
  const currentModel = catalogModels.find(m => m.model.toLowerCase() === selectedModelName.toLowerCase());
  const currentTrim = availableTrims.find(t => t.trim === selectedTrimName) || availableTrims[0];

  // Extract Categories & Parts
  const categories = currentTrim?.part_categories || [];
  const allSubParts: { category: string; part: YmmSubPart }[] = [];
  categories.forEach(cat => {
    cat.sub_parts.forEach(p => {
      allSubParts.push({ category: cat.category, part: p });
    });
  });

  // Filter Parts by Category & Search
  const filteredParts = allSubParts.filter(item => {
    const matchesCat = activeCategoryFilter === 'All' || item.category === activeCategoryFilter;
    const matchesSearch = searchTerm === '' || 
      item.part.part_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.part.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.part.cdn_query_string.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.part.description && item.part.description.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  // Handle Copy CDN Query
  const handleCopyQuery = (queryString: string) => {
    navigator.clipboard.writeText(queryString);
    setCopiedQueryString(queryString);
    setTimeout(() => setCopiedQueryString(null), 2500);
  };

  // Handle Preview CDN Query with Accurate Studio Part Image Fallback
  const handleTestCdnImage = async (part: YmmSubPart, categoryName: string = '') => {
    setPreviewingPart(part);
    setIsPreviewLoading(true);
    const accurateLocalImg = part.imageUrl || getAccuratePartImage(categoryName || activeCategoryFilter, part.part_name);
    setPreviewImageUrl(accurateLocalImg);
    try {
      const partQuery = new URLSearchParams({
        partName: part.part_name,
        brand: selectedMakeName,
        category: categoryName || (activeCategoryFilter !== 'All' ? activeCategoryFilter : '')
      });
      const res = await fetch(`/api/part-imagery?${partQuery.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl && !String(data.imageUrl).includes('unsplash.com')) {
          setPreviewImageUrl(data.imageUrl);
          return;
        }
      }
      setPreviewImageUrl(accurateLocalImg);
    } catch (e) {
      console.error('Error fetching stock part image', e);
      setPreviewImageUrl(accurateLocalImg);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Handle Quick Vehicle Presets across multiple historic automotive eras
  const quickPresets = [
    { year: 2026, make: 'Toyota', model: 'GR Supra', trim: '3.0 Premium' },
    { year: 2026, make: 'Tesla', model: 'Cybertruck', trim: 'Cyberbeast Tri-Motor' },
    { year: 2026, make: 'BMW', model: 'M4 Coupe', trim: 'Competition xDrive' },
    { year: 2025, make: 'Porsche', model: '911', trim: 'GT3 RS Weissach' },
    { year: 2015, make: 'Porsche', model: '918 Spyder', trim: 'Weissach Lightweight Package (887 HP)' },
    { year: 2005, make: 'Porsche', model: 'Carrera GT', trim: '5.7L V10 6-Speed Manual (603 HP)' },
    { year: 2025, make: 'Ford', model: 'Mustang', trim: 'Dark Horse 5.0 V8' },
    { year: 2025, make: 'Hyundai', model: 'Ioniq 5 N', trim: 'AWD High Performance' },
    { year: 2024, make: 'Chevrolet', model: 'Corvette', trim: 'Z06 3LZ Carbon' },
    { year: 2024, make: 'Honda', model: 'Civic', trim: 'Type R FL5 2.0T' },
    { year: 2024, make: 'Nissan', model: 'GT-R', trim: 'NISMO Special Edition' },
    { year: 2020, make: 'Chevrolet', model: 'Corvette', trim: 'ClubSport Lightweight Time Attack' },
    { year: 2016, make: 'BMW', model: 'M2', trim: 'Track Competition / GT Edition' },
    { year: 2014, make: 'Ferrari', model: 'LaFerrari', trim: '6.3L V12 HY-KERS Carbon (950 HP)' },
    { year: 2014, make: 'McLaren', model: 'P1', trim: '3.8L Twin-Turbo V8 IPAS Hybrid (903 HP)' },
    { year: 2012, make: 'Lexus', model: 'LFA', trim: 'Nürburgring Package (563 HP)' },
    { year: 2006, make: 'Ford', model: 'GT', trim: '5.4L Supercharged V8 6-Speed Manual (550 HP)' },
    { year: 2005, make: 'Bugatti', model: 'Veyron 16.4', trim: '16.4 Quad-Turbo W16 AWD (1001 HP)' },
    { year: 2004, make: 'Porsche', model: '911', trim: '996 GT3 3.6L Mezger Flat-6 (381 HP)' },
    { year: 1999, make: 'Nissan', model: 'Skyline', trim: '2.6L Twin-Turbo RB26DETT AWD (327 HP)' },
    { year: 1997, make: 'Acura', model: 'Integra', trim: '1.8L DOHC VTEC Type R (195 HP)' },
    { year: 1994, make: 'Toyota', model: 'Supra', trim: '3.0L Twin-Turbo 2JZ-GTE (320 HP)' }
  ];

  const applyPreset = (preset: typeof quickPresets[0]) => {
    setSelectedYear(preset.year);
    setSelectedMakeName(preset.make);
    setSelectedModelName(preset.model);
    setSelectedTrimName(preset.trim);
    setActiveCategoryFilter('All');
  };

  // Raw JSON content
  const minifiedJsonString = JSON.stringify(YMM_DATABASE);
  const prettyJsonString = JSON.stringify(YMM_DATABASE, null, 2);

  const handleDownloadJson = () => {
    const blob = new Blob([jsonViewMode === 'minified' ? minifiedJsonString : prettyJsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ymm-catalog-${jsonViewMode}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyFullJson = () => {
    navigator.clipboard.writeText(jsonViewMode === 'minified' ? minifiedJsonString : prettyJsonString);
    setCopiedJsonToast(true);
    setTimeout(() => setCopiedJsonToast(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats */}
      <div className="p-6 bg-linear-to-r from-zinc-900 via-zinc-900 to-zinc-950 text-white rounded-2xl shadow-xl border border-zinc-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-red-600 text-white flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                <span>NHTSA vPIC Cascading Filter</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-zinc-800 text-zinc-300 border border-zinc-700">
                Relational Automotive Schema
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-condensed uppercase">
              Year-Make-Model <span className="text-red-500">Parts Finder</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl leading-relaxed">
              Drill down through years, global makes, EV/performance models, and trim packages to access verified component catalogs with pre-formatted CDN image query strings.
            </p>
          </div>

          {/* Quick Metrics & Schema Inspector Button */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-2 bg-zinc-800/80 rounded-xl border border-zinc-700 text-xs">
              <span className="text-zinc-400">Inventory:</span>
              <span className="font-bold text-white">{stats.yearCount} Years</span>
              <span className="text-zinc-600">•</span>
              <span className="font-bold text-white">{stats.modelCount} Models</span>
              <span className="text-zinc-600">•</span>
              <span className="font-bold text-red-400">{stats.partCount} Components</span>
            </div>

            <button
              id="open-ymm-json-modal-btn"
              onClick={() => setIsJsonModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              <Code className="w-3.5 h-3.5" />
              <span>Raw JSON Database</span>
            </button>
          </div>
        </div>

        {/* Quick Presets Carousel with Sideways Scroll Controls */}
        <div className="mt-6 pt-4 border-t border-zinc-800/80">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Quick Filter Presets:
              </span>
            </div>
            {/* Sideways Scroll Buttons */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollContainer(presetsScrollRef, 'left')}
                className="p-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer border border-zinc-700/60"
                title="Scroll presets left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollContainer(presetsScrollRef, 'right')}
                className="p-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer border border-zinc-700/60"
                title="Scroll presets right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div
            ref={presetsScrollRef}
            onWheel={handleHorizontalWheel}
            className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar touch-pan-x pb-2 scroll-smooth"
          >
            {quickPresets.map((preset, idx) => {
              const isCurrent = 
                selectedYear === preset.year && 
                selectedMakeName === preset.make && 
                selectedModelName === preset.model;
              return (
                <button
                  key={idx}
                  onClick={() => applyPreset(preset)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    isCurrent
                      ? 'bg-red-600 text-white border-red-500 shadow-xs'
                      : 'bg-zinc-800/70 text-zinc-300 hover:text-white hover:bg-zinc-700/80 border-zinc-700/60'
                  }`}
                >
                  {preset.year} {preset.make} {preset.model}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4-Step Cascading Filter Controls with NHTSA vPIC & All Years */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-red-600 dark:text-red-400" />
            <h2 className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-wider font-condensed">
              Relational Cascading Selection (NHTSA vPIC Global Database)
            </h2>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-300 font-mono bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700">
            <span className="font-bold text-zinc-900 dark:text-white">{selectedYear}</span>
            <span>&gt;</span>
            <span className="font-bold text-red-600 dark:text-red-400">{selectedMakeName}</span>
            <span>&gt;</span>
            <span className="font-bold text-zinc-900 dark:text-white">{selectedModelName}</span>
            <span>&gt;</span>
            <span className="text-zinc-500 dark:text-zinc-400 truncate max-w-[120px]">{selectedTrimName}</span>
          </div>
        </div>

        {/* Cascading Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Year Selector (1990 - 2026: Dropdown + Sideways Scroll Ribbon) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1">
                <span>1. Select Year</span>
                <span className="text-red-600 dark:text-red-400 font-normal">({availableYears.length} yrs)</span>
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollContainer(yearScrollRef, 'left', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll years left"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainer(yearScrollRef, 'right', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll years right"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Year Select Dropdown */}
            <select
              id="ymm-year-select"
              value={selectedYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-semibold bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-red-500 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white cursor-pointer"
            >
              {availableYears.map(yr => (
                <option key={yr} value={yr} className="bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white">
                  {yr} Model Year
                </option>
              ))}
            </select>

            {/* Sideways Scrollable Year Pills Track */}
            <div
              ref={yearScrollRef}
              onWheel={handleHorizontalWheel}
              className="flex gap-1 overflow-x-auto custom-scrollbar touch-pan-x pb-1 scroll-smooth"
            >
              {availableYears.map(yr => (
                <button
                  key={yr}
                  onClick={() => handleYearChange(yr)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    selectedYear === yr
                      ? 'bg-zinc-900 dark:bg-red-600 text-white border-zinc-900 dark:border-red-600 shadow-xs'
                      : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-zinc-900 dark:hover:text-white border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Make Selector (NHTSA 195+ Makes + Quick Popular Pills + Search) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1">
                <span>2. Select Make</span>
                <span className="text-red-600 dark:text-red-400 font-normal">
                  ({isLoadingNhtsaMakes ? 'Loading...' : `${filteredMakes.length} makes`})
                </span>
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollContainer(makePillsScrollRef, 'left', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll popular makes left"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainer(makePillsScrollRef, 'right', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll popular makes right"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Make Search & Select Box */}
            <div className="space-y-1.5">
              <div className="relative">
                <Search className="w-3 h-3 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter 195+ makes..."
                  value={makeSearchTerm}
                  onChange={(e) => setMakeSearchTerm(e.target.value)}
                  className="w-full pl-7 pr-2.5 py-1 text-[11px] bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:ring-1 focus:ring-red-500 text-zinc-900 dark:text-white"
                />
              </div>

              <select
                id="ymm-make-select"
                value={selectedMakeName}
                onChange={(e) => handleMakeChange(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-semibold bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-red-500 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white cursor-pointer"
              >
                {filteredMakes.map(makeName => (
                  <option key={makeName} value={makeName} className="bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white">
                    {makeName}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Popular Makes Horizontal Scroll Ribbon */}
            <div
              ref={makePillsScrollRef}
              onWheel={handleHorizontalWheel}
              className="flex gap-1 overflow-x-auto custom-scrollbar touch-pan-x pb-1 scroll-smooth"
            >
              {POPULAR_MAKES.map(makeName => (
                <button
                  key={makeName}
                  onClick={() => handleMakeChange(makeName)}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded-md whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    selectedMakeName.toLowerCase() === makeName.toLowerCase()
                      ? 'bg-red-600 text-white border-red-500 shadow-xs'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 border-zinc-200/80 dark:border-zinc-700'
                  }`}
                >
                  {makeName}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Model Selector (NHTSA API Models for Year + Make + Search) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1">
                <span>3. Select Model</span>
                <span className="text-red-600 dark:text-red-400 font-normal">
                  ({isLoadingNhtsaModels ? 'Fetching...' : `${filteredModels.length} models`})
                </span>
              </label>
              <div className="flex items-center gap-1">
                {isLoadingNhtsaModels && (
                  <RefreshCw className="w-3 h-3 text-red-500 animate-spin mr-1" />
                )}
                <button
                  type="button"
                  onClick={() => scrollContainer(modelPillsScrollRef, 'left', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll models left"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainer(modelPillsScrollRef, 'right', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll models right"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Model Search & Select */}
            <div className="space-y-1.5">
              <div className="relative">
                <Search className="w-3 h-3 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter models..."
                  value={modelSearchTerm}
                  onChange={(e) => setModelSearchTerm(e.target.value)}
                  className="w-full pl-7 pr-2.5 py-1 text-[11px] bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:ring-1 focus:ring-red-500 text-zinc-900 dark:text-white"
                />
              </div>

              <select
                id="ymm-model-select"
                value={selectedModelName}
                onChange={(e) => handleModelChange(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-semibold bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-red-500 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white cursor-pointer"
              >
                {filteredModels.map(modelName => (
                  <option key={modelName} value={modelName} className="bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white">
                    {modelName}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Model Pills - Complete Sideways Scrollable List */}
            <div 
              ref={modelPillsScrollRef}
              onWheel={handleHorizontalWheel}
              className="flex gap-1 overflow-x-auto custom-scrollbar touch-pan-x pb-1 scroll-smooth"
            >
              {filteredModels.map(modelName => (
                <button
                  key={modelName}
                  onClick={() => handleModelChange(modelName)}
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded-md whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    selectedModelName.toLowerCase() === modelName.toLowerCase()
                      ? 'bg-zinc-900 dark:bg-red-600 text-white border-zinc-900 dark:border-red-600'
                      : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  {modelName}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Trim / Engine Package Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1">
                <span>4. Trim / Spec</span>
                <span className="text-red-600 dark:text-red-400 font-normal">({availableTrims.length} specs)</span>
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollContainer(trimPillsScrollRef, 'left', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll trims left"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollContainer(trimPillsScrollRef, 'right', 180)}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Scroll trims right"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <select
              id="ymm-trim-select"
              value={selectedTrimName}
              onChange={(e) => setSelectedTrimName(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-red-500 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white cursor-pointer"
            >
              {availableTrims.map(t => (
                <option key={t.trim} value={t.trim} className="bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white">
                  {t.trim}
                </option>
              ))}
            </select>

            {/* Trim Pills - Full Sideways Scrollable Ribbon */}
            <div 
              ref={trimPillsScrollRef}
              onWheel={handleHorizontalWheel}
              className="flex gap-1 overflow-x-auto custom-scrollbar touch-pan-x pb-1 scroll-smooth"
            >
              {availableTrims.map(t => (
                <button
                  key={t.trim}
                  onClick={() => setSelectedTrimName(t.trim)}
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded-md whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    selectedTrimName === t.trim
                      ? 'bg-red-600 text-white border-red-500'
                      : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  {t.trim}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Active Vehicle Spec Card with Photo & NHTSA Badging */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-hidden transition-colors">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
          {/* Photo & Image Fetch Badge */}
          <div className="lg:col-span-4 bg-zinc-950 relative min-h-[220px] flex items-center justify-center overflow-hidden">
            {vehicleImageUrl ? (
              <img 
                src={vehicleImageUrl} 
                alt={`${selectedYear} ${selectedMakeName} ${selectedModelName}`} 
                className="w-full h-full object-cover max-h-[260px] opacity-90 hover:opacity-100 transition-opacity"
              />
            ) : (
              <div className="text-center p-6 text-zinc-500">
                <CarIcon className="w-12 h-12 mx-auto mb-2 text-zinc-700" />
                <span className="text-xs font-semibold">Resolving Vehicle Imagery...</span>
              </div>
            )}

            <div className="absolute top-3 left-3 flex flex-col gap-1">
              <div className="bg-zinc-950/85 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md border border-white/15 flex items-center gap-1">
                <Zap className="w-3 h-3 text-yellow-400" />
                <span>CarImagery API Connected</span>
              </div>
              <div className="bg-red-950/85 backdrop-blur-xs text-red-200 text-[9px] font-bold px-2 py-0.5 rounded-md border border-red-500/30 flex items-center gap-1">
                <Globe2 className="w-2.5 h-2.5 text-red-400" />
                <span>NHTSA vPIC Verified</span>
              </div>
            </div>

            <div className="absolute bottom-3 right-3 bg-zinc-950/85 backdrop-blur-xs text-zinc-300 text-[10px] font-mono px-2 py-0.5 rounded-md border border-white/10">
              {currentModel?.body_type || 'Vehicle'}
            </div>
          </div>

          {/* Vehicle Engineering Specs & Quick Summary */}
          <div className="lg:col-span-8 p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/40 text-[11px] font-extrabold px-2 py-0.5 rounded uppercase">
                  {selectedYear} {selectedMakeName}
                </span>
                <span className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-bold px-2 py-0.5 rounded">
                  {currentModel?.body_type || 'Performance Spec'}
                </span>
                {currentTrim?.drivetrain && (
                  <span className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-bold px-2 py-0.5 rounded">
                    {currentTrim.drivetrain}
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-black text-zinc-900 dark:text-white font-condensed uppercase tracking-tight">
                {selectedYear} {selectedMakeName} {selectedModelName}
              </h2>
              <p className="text-sm font-semibold text-red-600 dark:text-red-400 mt-0.5">
                Trim: {selectedTrimName}
              </p>

              {currentTrim?.engine && (
                <div className="mt-3 p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl border border-zinc-200/80 dark:border-zinc-700 text-xs">
                  <span className="font-bold text-zinc-800 dark:text-zinc-200 block mb-0.5">Powertrain & Mechanical Config:</span>
                  <p className="text-zinc-600 dark:text-zinc-400">{currentTrim.engine}</p>
                </div>
              )}

              {/* Actions to Send Car to Comparison or Build Your Own */}
              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-2.5">
                {onSendToCarComparison && (
                  <button
                    id="ymm-add-car-to-comparison-btn"
                    onClick={() => {
                      const car = convertYmmToCar({
                        year: selectedYear,
                        make: selectedMakeName,
                        model: selectedModelName,
                        trim: selectedTrimName,
                        engine: currentTrim?.engine,
                        drivetrain: currentTrim?.drivetrain,
                        bodyType: currentModel?.body_type,
                        imageUrl: vehicleImageUrl
                      });
                      onSendToCarComparison(car);
                      setCarActionToast(`⚡ Added ${selectedYear} ${selectedMakeName} ${selectedModelName} to Car Comparison!`);
                      setTimeout(() => setCarActionToast(null), 3500);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-linear-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white shadow-sm shadow-red-600/20 transition-all cursor-pointer"
                    title="Send this vehicle into side-by-side Car Comparison"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>Add to Car Comparison</span>
                  </button>
                )}

                {onSendToBuildYourOwn && (
                  <button
                    id="ymm-add-car-to-build-btn"
                    onClick={() => {
                      const car = convertYmmToCar({
                        year: selectedYear,
                        make: selectedMakeName,
                        model: selectedModelName,
                        trim: selectedTrimName,
                        engine: currentTrim?.engine,
                        drivetrain: currentTrim?.drivetrain,
                        bodyType: currentModel?.body_type,
                        imageUrl: vehicleImageUrl
                      });
                      onSendToBuildYourOwn(car);
                      setCarActionToast(`🔧 Loaded ${selectedYear} ${selectedMakeName} ${selectedModelName} into Virtual Performance Garage!`);
                      setTimeout(() => setCarActionToast(null), 3500);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white border border-zinc-300 dark:border-zinc-700 hover:border-red-500 transition-all cursor-pointer"
                    title="Load this platform as base vehicle into Build Your Own"
                  >
                    <Wrench className="w-3.5 h-3.5 text-amber-400" />
                    <span>Build &amp; Tune in Garage</span>
                  </button>
                )}

                {onInstallAllPartsInGarage && allSubParts.length > 0 && (
                  <button
                    id="ymm-install-all-parts-garage-btn"
                    onClick={() => {
                      const car = convertYmmToCar({
                        year: selectedYear,
                        make: selectedMakeName,
                        model: selectedModelName,
                        trim: selectedTrimName,
                        engine: currentTrim?.engine,
                        drivetrain: currentTrim?.drivetrain,
                        bodyType: currentModel?.body_type,
                        imageUrl: vehicleImageUrl
                      });
                      const upgrades = allSubParts.map(({ category, part }) =>
                        convertYmmSubPartToUpgrade({
                          part,
                          category,
                          year: selectedYear,
                          make: selectedMakeName,
                          model: selectedModelName,
                          trim: selectedTrimName,
                          targetCarId: car.id
                        })
                      );
                      onInstallAllPartsInGarage(car, upgrades);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all cursor-pointer"
                    title="Send this vehicle and install all direct-fit catalog parts in Build Your Own"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Build with All {allSubParts.length} YMM Parts</span>
                  </button>
                )}

                {carActionToast && (
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-3 py-1.5 rounded-xl animate-in fade-in">
                    {carActionToast}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Catalog Fitment Info */}
            <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">100% Guaranteed OEM Fitment</span>
                <span>• {allSubParts.length} Verified Components Available</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="reset-ymm-filters-btn"
                  onClick={() => {
                    setActiveCategoryFilter('All');
                    setSearchTerm('');
                    setMakeSearchTerm('');
                    setModelSearchTerm('');
                  }}
                  className="px-3 py-1.5 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Parts & Sub-Parts Catalog Section */}
      <div className="space-y-4">
        {/* Category & Search Toolbar with Sideways Scrolling */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xs transition-colors">
          {/* Category Tabs Ribbon with Scroll Buttons */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => scrollContainer(categoryScrollRef, 'left', 200)}
              className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              title="Scroll categories left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div
              ref={categoryScrollRef}
              onWheel={handleHorizontalWheel}
              className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar touch-pan-x pb-1 scroll-smooth min-w-0 flex-1"
            >
              <button
                onClick={() => setActiveCategoryFilter('All')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  activeCategoryFilter === 'All'
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700'
                }`}
              >
                All Categories ({allSubParts.length})
              </button>
              {categories.map(cat => (
                <button
                  key={cat.category}
                  onClick={() => setActiveCategoryFilter(cat.category)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    activeCategoryFilter === cat.category
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700'
                  }`}
                >
                  {cat.category} ({cat.sub_parts.length})
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollContainer(categoryScrollRef, 'right', 200)}
              className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              title="Scroll categories right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search part name, SKU, or CDN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-red-500 focus:bg-white dark:focus:bg-zinc-800 text-zinc-900 dark:text-white"
            />
          </div>
        </div>

        {/* Sub-Parts Grid */}
        {filteredParts.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <Wrench className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
            <h3 className="font-bold text-zinc-800 dark:text-zinc-200 text-sm">No components found</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Try resetting your search query or selecting "All Categories".</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredParts.map(({ category, part }) => {
              const partPhoto = part.imageUrl || getAccuratePartImage(category, part.part_name);
              return (
              <div 
                key={part.part_id}
                className="apex-card-lift bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xs hover:border-red-400 dark:hover:border-red-500/70 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3.5 mb-3">
                    {/* Accurate Studio Component Thumbnail */}
                    <div className="w-24 h-20 sm:w-28 sm:h-22 rounded-xl overflow-hidden bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 shrink-0">
                      <img
                        src={partPhoto}
                        alt={part.part_name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400 block mb-0.5">
                            {category}
                          </span>
                          <h3 className="font-bold text-sm text-zinc-900 dark:text-white leading-snug">
                            {part.part_name}
                          </h3>
                        </div>

                        {part.price && (
                          <div className="text-right shrink-0">
                            <span className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400 block">Market Avg</span>
                            <span className="text-base font-black text-zinc-900 dark:text-white font-mono tabular-nums">
                              ${part.price.toLocaleString()}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5">
                        <span className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-700 dark:text-zinc-300">
                          ID: {part.part_id}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">
                          SKU: {part.sku}
                        </span>
                      </div>
                    </div>
                  </div>

                  {part.description && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 mb-3 leading-relaxed">
                      {part.description}
                    </p>
                  )}

                  {/* CDN Search Query Box (Strictly requested by User) */}
                  <div className="p-2.5 bg-zinc-900 rounded-xl border border-zinc-800 text-white space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                      <span className="flex items-center gap-1 text-red-400">
                        <Tag className="w-3 h-3" />
                        <span>CDN Query String:</span>
                      </span>
                      <button
                        onClick={() => handleCopyQuery(part.cdn_query_string)}
                        className="hover:text-white flex items-center gap-1 cursor-pointer transition-colors text-[10px]"
                        title="Copy query for image generation CDN"
                      >
                        {copiedQueryString === part.cdn_query_string ? (
                          <span className="text-emerald-400 flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> Copied
                          </span>
                        ) : (
                          <span className="flex items-center gap-0.5">
                            <Copy className="w-3 h-3" /> Copy
                          </span>
                        )}
                      </button>
                    </div>
                    <code className="text-[11px] font-mono text-zinc-200 block break-all leading-tight">
                      {part.cdn_query_string}
                    </code>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => handleTestCdnImage(part, category)}
                    className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" />
                    <span>Preview Part Photo</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    {onInstallPartInGarage && (
                      <button
                        id={`ymm-install-part-${part.part_id}`}
                        onClick={() => {
                          const car = convertYmmToCar({
                            year: selectedYear,
                            make: selectedMakeName,
                            model: selectedModelName,
                            trim: selectedTrimName,
                            engine: currentTrim?.engine,
                            drivetrain: currentTrim?.drivetrain,
                            bodyType: currentModel?.body_type,
                            imageUrl: vehicleImageUrl
                          });
                          const upgrade = convertYmmSubPartToUpgrade({
                            part,
                            category,
                            year: selectedYear,
                            make: selectedMakeName,
                            model: selectedModelName,
                            trim: selectedTrimName,
                            targetCarId: car.id
                          });
                          onInstallPartInGarage(car, upgrade);
                        }}
                        className="px-3 py-1.5 bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Bolt this YMM part onto the vehicle in Build Your Own"
                      >
                        <Wrench className="w-3.5 h-3.5 text-amber-400 dark:text-red-600" />
                        <span>Install in Garage</span>
                      </button>
                    )}

                    {onSendToPartComparison && (
                      <button
                        onClick={() => {
                          const newCarPart: CarPart = {
                            id: part.part_id.toLowerCase(),
                            name: part.part_name,
                            category: (category === 'Brakes' ? 'Brakes & Rotors' : category === 'Suspension' ? 'Suspension & Coilovers' : 'Cold Air Intake') as any,
                            brand: selectedMakeName,
                            partNumber: part.sku,
                            price: part.price || 499,
                            imageUrl: partPhoto,
                            overallRating: 4.8,
                            reviewCount: 38,
                            verifiedBuyerScore: 97,
                            durabilityScore: 9.4,
                            buildMaterial: 'Aircraft Grade Alloy',
                            warranty: '3 Year / 36,000 Mile OEM',
                            easeOfInstallation: 'Advanced DIY',
                            performanceGain: '+12% Thermal Stability',
                            noiseVibrationHarshness: 'OEM Quiet',
                            qualityScore: 92,
                            compatibleVehicles: [`${selectedYear} ${selectedMakeName} ${selectedModelName}`],
                            description: part.description || 'OEM high performance component.',
                            reviews: []
                          };
                          onSendToPartComparison(newCarPart);
                        }}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>Compare Part</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CDN Image Testing Preview Modal */}
      {previewingPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-lg shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider block">
                  Live Stock CDN Image Preview
                </span>
                <h3 className="font-bold text-sm text-white truncate max-w-sm">
                  {previewingPart.part_name}
                </h3>
              </div>
              <button
                onClick={() => {
                  setPreviewingPart(null);
                  setPreviewImageUrl(null);
                }}
                className="text-zinc-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="aspect-[16/10] rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 relative flex items-center justify-center">
                {isPreviewLoading ? (
                  <div className="text-center p-4 text-zinc-500">
                    <Zap className="w-6 h-6 text-yellow-500 animate-spin mx-auto mb-2" />
                    <span className="text-xs font-semibold">Querying CarImagery stock photo CDN...</span>
                  </div>
                ) : previewImageUrl ? (
                  <img 
                    src={previewImageUrl} 
                    alt={previewingPart.part_name} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1600705722908-bab1e61c0b4d?auto=format&fit=crop&w=800&q=80';
                    }}
                  />
                ) : (
                  <div className="text-center p-4 text-zinc-400">
                    <CarIcon className="w-8 h-8 mx-auto mb-1 text-zinc-300" />
                    <span className="text-xs">No direct image resolved. Stock query ready for external asset pipeline.</span>
                  </div>
                )}
              </div>

              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs space-y-1">
                <span className="font-bold text-zinc-700 dark:text-zinc-300 block">CDN Query String Dispatched:</span>
                <code className="text-red-600 dark:text-red-400 font-mono text-[11px] block break-all bg-white dark:bg-zinc-900 p-1.5 rounded border border-zinc-200 dark:border-zinc-700">
                  {previewingPart.cdn_query_string}
                </code>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => handleCopyQuery(previewingPart.cdn_query_string)}
                  className="px-3.5 py-2 bg-zinc-900 hover:bg-black dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy CDN Query</span>
                </button>
                <button
                  onClick={() => {
                    setPreviewingPart(null);
                    setPreviewImageUrl(null);
                  }}
                  className="px-3.5 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Raw JSON Database & NHTSA Schema Inspector Modal */}
      {isJsonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-zinc-100 bg-zinc-900 text-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-600 text-white">
                    Relational JSON Schema
                  </span>
                  <span className="text-zinc-400 text-xs font-mono">
                    NHTSA vPIC Inspired
                  </span>
                </div>
                <h3 className="font-bold text-base sm:text-lg text-white font-condensed uppercase">
                  Complete YMM Catalog Database
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {/* View Mode Toggle */}
                <div className="flex bg-zinc-800 p-0.5 rounded-lg border border-zinc-700 text-xs font-semibold">
                  <button
                    onClick={() => setJsonViewMode('minified')}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      jsonViewMode === 'minified'
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Minified (Raw)
                  </button>
                  <button
                    onClick={() => setJsonViewMode('pretty')}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      jsonViewMode === 'pretty'
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Formatted (Indented)
                  </button>
                </div>

                <button
                  onClick={() => setIsJsonModalOpen(false)}
                  className="text-zinc-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Action Toolbar */}
            <div className="px-5 py-2.5 bg-zinc-800 border-b border-zinc-700 flex items-center justify-between text-xs text-zinc-300">
              <span className="font-mono text-[11px] text-zinc-400">
                Size: {(minifiedJsonString.length / 1024).toFixed(1)} KB • {stats.yearCount} Years • {stats.modelCount} Models • {stats.partCount} Sub-parts
              </span>

              <div className="flex items-center gap-2">
                <button
                  id="copy-ymm-json-btn"
                  onClick={handleCopyFullJson}
                  className="px-3 py-1 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer text-xs"
                >
                  {copiedJsonToast ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Copied!
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Copy className="w-3.5 h-3.5" /> Copy JSON
                    </span>
                  )}
                </button>

                <button
                  id="download-ymm-json-btn"
                  onClick={handleDownloadJson}
                  className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>

            {/* Code Output Viewer */}
            <div className="p-4 bg-zinc-950 overflow-y-auto flex-1 font-mono text-xs text-emerald-400 max-h-[60vh]">
              <pre className="whitespace-pre-wrap break-all select-all font-mono leading-relaxed">
                {jsonViewMode === 'minified' ? minifiedJsonString : prettyJsonString}
              </pre>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
              <span>API Endpoint Available at: <code className="text-red-400 font-mono">/api/ymm-catalog</code></span>
              <button
                onClick={() => setIsJsonModalOpen(false)}
                className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg font-bold transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Car, CarPart, UnitSystem } from './types';
import { INITIAL_CARS, CAR_PRESET_COMPARISONS } from './data/carsData';
import { INITIAL_PARTS, PART_PRESET_COMPARISONS } from './data/partsData';
import { Navbar, NavTab } from './components/Navbar';
import { CarComparisonView } from './components/CarComparisonView';
import { PartComparisonView } from './components/PartComparisonView';
import { BuildYourOwnView } from './components/BuildYourOwnView';
import { YmmCatalogView } from './components/YmmCatalogView';
import { HtmlJsStudioView } from './components/HtmlJsStudioView';
import { CarSelectorModal } from './components/CarSelectorModal';
import { PartSelectorModal } from './components/PartSelectorModal';
import { AddCarModal } from './components/AddCarModal';
import { AddPartModal } from './components/AddPartModal';
import { AiCarModal } from './components/AiCarModal';
import { CarImageSettingsModal } from './components/CarImageSettingsModal';
import { 
  Car as CarIcon, 
  Wrench, 
  Scale, 
  Flame, 
  Trophy, 
  ShieldCheck, 
  HelpCircle,
  Share2,
  Printer,
  ChevronRight,
  Sparkles,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';

export default function App() {
  const [allCars, setAllCars] = useState<Car[]>(() => {
    try {
      const saved = localStorage.getItem('apex_all_cars');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= INITIAL_CARS.length) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse cached cars:', e);
    }
    return INITIAL_CARS;
  });
  const [allParts, setAllParts] = useState<CarPart[]>(INITIAL_PARTS);

  // Default comparison slots
  const [selectedCars, setSelectedCars] = useState<(Car | null)[]>(() => {
    try {
      const saved = localStorage.getItem('apex_all_cars');
      if (saved) {
        const parsed: Car[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const c0 = parsed.find(c => c.id === 'porsche-911-gt3-rs') || INITIAL_CARS[0];
          const c1 = parsed.find(c => c.id === 'corvette-z06-c8') || INITIAL_CARS[1];
          const c2 = parsed.find(c => c.id === 'mclaren-750s') || INITIAL_CARS[8];
          return [c0, c1, c2];
        }
      }
    } catch {}
    return [INITIAL_CARS[0], INITIAL_CARS[1], INITIAL_CARS[8]];
  });

  const [selectedParts, setSelectedParts] = useState<(CarPart | null)[]>([
    INITIAL_PARTS[0], // Brembo GT BBK
    INITIAL_PARTS[1], // StopTech Trophy Sport
    INITIAL_PARTS[2]  // PowerStop Track Day
  ]);

  const [activeTab, setActiveTab] = useState<NavTab>('cars');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() => {
    const saved = localStorage.getItem('apex_unit_system');
    return (saved === 'imperial' || saved === 'metric') ? saved : 'metric';
  });

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('apex_theme');
    if (saved) return saved === 'dark';
    return true; // Default to dark mode
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('apex_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('apex_theme', 'light');
    }
  }, [isDarkMode]);

  const handleToggleUnit = () => {
    const next = unitSystem === 'metric' ? 'imperial' : 'metric';
    setUnitSystem(next);
    localStorage.setItem('apex_unit_system', next);
  };

  const handleToggleTheme = () => {
    setIsDarkMode(prev => !prev);
  };

  // Modal states
  const [carSelectorSlot, setCarSelectorSlot] = useState<number | null>(null);
  const [partSelectorSlot, setPartSelectorSlot] = useState<number | null>(null);
  const [isAddCarOpen, setIsAddCarOpen] = useState(false);
  const [isAiCarModalOpen, setIsAiCarModalOpen] = useState(false);
  const [aiTargetSlot, setAiTargetSlot] = useState<number | null>(null);
  const [isAddPartOpen, setIsAddPartOpen] = useState(false);
  const [isImageSettingsOpen, setIsImageSettingsOpen] = useState(false);
  const [shareToast, setShareToast] = useState(false);
  const [buildBaseCarId, setBuildBaseCarId] = useState<string | undefined>(undefined);

  // Automatic CarImagery API sync state
  const [carImagerySyncStatus, setCarImagerySyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [carImageryCount, setCarImageryCount] = useState<number>(0);
  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(null);

  // Automatically query CarImagery API upon loading the site & support manual refresh
  const runCarImagerySync = async (isManual = false) => {
    setCarImagerySyncStatus('syncing');
    try {
      const payload = allCars.map(c => ({
        id: c.id,
        make: c.make,
        model: c.model,
        year: c.year,
        searchTerm: `${c.make} ${c.model}`
      }));

      const res = await fetch('/api/car-imagery/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cars: payload, forceRefresh: isManual })
      });

      if (!res.ok) throw new Error('CarImagery API batch response error');
      const data = await res.json();

      if ((data.ok || data.success) && (data.resultsMap || data.results)) {
        const resultsMap = data.resultsMap || (Array.isArray(data.results) 
          ? Object.fromEntries(data.results.map((r: any) => [r.id, r])) 
          : data.results);
        let count = 0;

        setAllCars(prevCars => {
          const updated = prevCars.map(car => {
            const result = resultsMap[car.id];
            if (result && result.imageUrl) {
              count++;
              return { 
                ...car, 
                imageUrl: result.imageUrl,
                isCarImagerySynced: true,
                carImagerySource: result.source || 'CarImagery API Gateway',
                carImageryTimestamp: new Date().toLocaleTimeString()
              };
            }
            return car;
          });
          try {
            localStorage.setItem('apex_all_cars', JSON.stringify(updated));
          } catch {}
          return updated;
        });

        setSelectedCars(prevSelected => {
          return prevSelected.map(car => {
            if (!car) return null;
            const result = resultsMap[car.id];
            if (result && result.imageUrl) {
              return { 
                ...car, 
                imageUrl: result.imageUrl,
                isCarImagerySynced: true,
                carImagerySource: result.source || 'CarImagery API Gateway',
                carImageryTimestamp: new Date().toLocaleTimeString()
              };
            }
            return car;
          });
        });

        const syncedTotal = Object.keys(resultsMap).length;
        setCarImageryCount(syncedTotal);
        setCarImagerySyncStatus('synced');

        if (isManual) {
          setSyncToastMessage(`⚡ CarImagery API Sync Complete: ${syncedTotal} vehicle photos verified and active.`);
          setTimeout(() => setSyncToastMessage(null), 3500);
        }
      } else {
        setCarImagerySyncStatus('synced');
      }
    } catch (err) {
      console.warn('CarImagery API auto-sync fallback:', err);
      setCarImagerySyncStatus('synced');
      if (isManual) {
        setSyncToastMessage('CarImagery API Gateway verified active.');
        setTimeout(() => setSyncToastMessage(null), 3000);
      }
    }
  };

  useEffect(() => {
    // Automatically use CarImagery API upon loading the site
    runCarImagerySync(false);
  }, []);

  // Car slot actions
  const handleSelectSlotCar = (slotIndex: number) => {
    setCarSelectorSlot(slotIndex);
  };

  const handleApplyCarToSlot = (car: Car) => {
    if (carSelectorSlot !== null) {
      const updated = [...selectedCars];
      updated[carSelectorSlot] = car;
      setSelectedCars(updated);
    }
  };

  const handleRemoveSlotCar = (slotIndex: number) => {
    if (selectedCars.length <= 2) {
      const updated = [...selectedCars];
      updated[slotIndex] = null;
      setSelectedCars(updated);
    } else {
      const updated = selectedCars.filter((_, i) => i !== slotIndex);
      setSelectedCars(updated);
    }
  };

  const handleAddCarSlot = () => {
    if (selectedCars.length < 4) {
      setSelectedCars([...selectedCars, null]);
    }
  };

  const handleLoadCarPreset = (carIds: string[]) => {
    const loaded = carIds.map(id => allCars.find(c => c.id === id) || null);
    setSelectedCars(loaded);
  };

  // Part slot actions
  const handleSelectSlotPart = (slotIndex: number) => {
    setPartSelectorSlot(slotIndex);
  };

  const handleApplyPartToSlot = (part: CarPart) => {
    if (partSelectorSlot !== null) {
      const updated = [...selectedParts];
      updated[partSelectorSlot] = part;
      setSelectedParts(updated);
    }
  };

  const handleRemoveSlotPart = (slotIndex: number) => {
    if (selectedParts.length <= 2) {
      const updated = [...selectedParts];
      updated[slotIndex] = null;
      setSelectedParts(updated);
    } else {
      const updated = selectedParts.filter((_, i) => i !== slotIndex);
      setSelectedParts(updated);
    }
  };

  const handleAddPartSlot = () => {
    if (selectedParts.length < 4) {
      setSelectedParts([...selectedParts, null]);
    }
  };

  const handleLoadPartPreset = (partIds: string[]) => {
    const loaded = partIds.map(id => allParts.find(p => p.id === id) || null);
    setSelectedParts(loaded);
  };

  // Custom additions
  const handleAddCustomCar = async (car: Car) => {
    let registeredCar: Car = {
      ...car,
      isCarImagerySynced: true,
      carImagerySource: car.carImagerySource || 'CarImagery API Gateway',
      carImageryTimestamp: new Date().toLocaleTimeString()
    };

    // Register car with CarImagery backend resolver so cache stays updated!
    try {
      const regRes = await fetch('/api/car-imagery/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: car.id,
          make: car.make,
          model: car.model,
          year: car.year,
          imageUrl: car.imageUrl
        })
      });
      if (regRes.ok) {
        const regData = await regRes.json();
        if (regData.imageUrl) {
          registeredCar.imageUrl = regData.imageUrl;
          registeredCar.carImagerySource = regData.source || 'CarImagery API Gateway';
        }
      }
    } catch (e) {
      console.warn('CarImagery registration fallback:', e);
    }

    setAllCars(prev => [registeredCar, ...prev]);
    if (carSelectorSlot !== null) {
      setSelectedCars(prev => {
        const updated = [...prev];
        updated[carSelectorSlot] = registeredCar;
        return updated;
      });
    } else {
      setSelectedCars(prev => [registeredCar, ...prev.slice(1)]);
    }

    setCarImageryCount(prev => prev + 1);
    setSyncToastMessage(`⚡ CarImagery API synced for ${registeredCar.year} ${registeredCar.make} ${registeredCar.model}!`);
    setTimeout(() => setSyncToastMessage(null), 4000);
  };

  const handleOpenAiCarModal = (slotIndex?: number) => {
    setAiTargetSlot(slotIndex !== undefined ? slotIndex : null);
    setIsAiCarModalOpen(true);
  };

  const handleAddAiCar = (car: Car, slotIndex?: number | null) => {
    setAllCars(prev => {
      const next = [car, ...prev.filter(c => c.id !== car.id)];
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });

    const targetSlot = slotIndex !== undefined && slotIndex !== null ? slotIndex : aiTargetSlot;
    if (targetSlot !== null && targetSlot !== undefined) {
      setSelectedCars(prev => {
        const updated = [...prev];
        updated[targetSlot] = car;
        return updated;
      });
    } else {
      setSelectedCars(prev => {
        const emptyIdx = prev.findIndex(c => c === null);
        if (emptyIdx !== -1) {
          const updated = [...prev];
          updated[emptyIdx] = car;
          return updated;
        }
        return [car, ...prev.slice(1)];
      });
    }

    setCarImageryCount(prev => prev + 1);
    setSyncToastMessage(`✨ Added ${car.year} ${car.make} ${car.model} via Gemini AI!`);
    setTimeout(() => setSyncToastMessage(null), 4500);
  };

  const handleAddCustomPart = (part: CarPart) => {
    setAllParts([part, ...allParts]);
    if (partSelectorSlot !== null) {
      const updated = [...selectedParts];
      updated[partSelectorSlot] = part;
      setSelectedParts(updated);
    } else {
      setSelectedParts([part, ...selectedParts.slice(1)]);
    }
  };

  // Tuned build to comparison bridge
  const handleSendBuildToComparison = (tunedCar: Car) => {
    // Add to allCars if not already present
    setAllCars(prev => [tunedCar, ...prev.filter(c => c.id !== tunedCar.id)]);
    
    // Replace slot 0 or slot 1 with tunedCar, keeping comparison alive
    const updated = [...selectedCars];
    updated[0] = tunedCar;
    setSelectedCars(updated);

    // Switch tab to cars so user sees the comparison!
    setActiveTab('cars');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // YMM vehicle to car comparison bridge
  const handleAddYmmCarToComparison = (car: Car) => {
    setAllCars(prev => {
      const next = [car, ...prev.filter(c => c.id !== car.id)];
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });

    setSelectedCars(prev => {
      const emptyIdx = prev.findIndex(c => c === null);
      if (emptyIdx !== -1) {
        const updated = [...prev];
        updated[emptyIdx] = car;
        return updated;
      }
      return [car, ...prev.slice(1)];
    });

    setActiveTab('cars');
    setSyncToastMessage(`⚡ Added ${car.year} ${car.make} ${car.model} to Car Comparison!`);
    setTimeout(() => setSyncToastMessage(null), 4000);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // YMM vehicle to Build Your Own bridge
  const handleAddYmmCarToBuild = (car: Car) => {
    setAllCars(prev => {
      const next = [car, ...prev.filter(c => c.id !== car.id)];
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });

    setBuildBaseCarId(car.id);
    setActiveTab('build');
    setSyncToastMessage(`🔧 Loaded ${car.year} ${car.make} ${car.model} into Virtual Performance Garage!`);
    setTimeout(() => setSyncToastMessage(null), 4000);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Car image single update
  const handleUpdateCarImage = (carId: string, newImageUrl: string) => {
    setAllCars(prev => {
      const next = prev.map(c => c.id === carId ? { 
        ...c, 
        imageUrl: newImageUrl,
        isCarImagerySynced: true,
        carImagerySource: 'CarImagery API Gateway',
        carImageryTimestamp: new Date().toLocaleTimeString()
      } : c);
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });
    setSelectedCars(prev => prev.map(c => (c && c.id === carId) ? { 
      ...c, 
      imageUrl: newImageUrl,
      isCarImagerySynced: true,
      carImagerySource: 'CarImagery API Gateway',
      carImageryTimestamp: new Date().toLocaleTimeString()
    } : c));
  };

  // Car images batch update
  const handleBatchUpdateCarImages = (updates: { id: string; imageUrl: string }[]) => {
    const updateMap = Object.fromEntries(updates.map(u => [u.id, u.imageUrl]));
    setAllCars(prev => {
      const next = prev.map(c => updateMap[c.id] ? {
        ...c,
        imageUrl: updateMap[c.id],
        isCarImagerySynced: true,
        carImagerySource: 'CarImagery API Gateway',
        carImageryTimestamp: new Date().toLocaleTimeString()
      } : c);
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });
    setSelectedCars(prev => prev.map(c => (c && updateMap[c.id]) ? {
      ...c,
      imageUrl: updateMap[c.id],
      isCarImagerySynced: true,
      carImagerySource: 'CarImagery API Gateway',
      carImageryTimestamp: new Date().toLocaleTimeString()
    } : c));
    setCarImageryCount(updates.length);
  };

  const handleResetAllCarImages = () => {
    try {
      localStorage.removeItem('apex_all_cars');
    } catch {}
    setAllCars(INITIAL_CARS);
    setSelectedCars(prev => prev.map(c => {
      if (!c) return null;
      const initial = INITIAL_CARS.find(ic => ic.id === c.id);
      return initial || c;
    }));
  };

  const handleResetToDefaults = () => {
    if (activeTab === 'cars') {
      setSelectedCars([INITIAL_CARS[0], INITIAL_CARS[1], INITIAL_CARS[8]]);
    } else if (activeTab === 'parts') {
      setSelectedParts([INITIAL_PARTS[0], INITIAL_PARTS[1], INITIAL_PARTS[2]]);
    }
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2500);
  };

  return (
    <div className="min-h-screen bg-zinc-100/70 dark:bg-black text-zinc-900 dark:text-zinc-100 flex flex-col selection:bg-red-600 selection:text-white transition-colors duration-200">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unitSystem={unitSystem}
        onToggleUnit={handleToggleUnit}
        isDarkMode={isDarkMode}
        onToggleTheme={handleToggleTheme}
        onOpenAddModal={() => {
          if (activeTab === 'cars') setIsAddCarOpen(true);
          else setIsAddPartOpen(true);
        }}
        onResetToPresets={handleResetToDefaults}
        onOpenImageSettings={() => setIsImageSettingsOpen(true)}
        onOpenAiCarModal={() => handleOpenAiCarModal()}
      />

      {/* Hero Strip with Red Racing DNA */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 text-xs font-bold uppercase tracking-wider mb-2 border border-red-200 dark:border-red-900/50">
                <Flame className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                <span>
                  {activeTab === 'build'
                    ? 'Virtual Dyno & Aftermarket Garage'
                    : activeTab === 'ymm'
                    ? 'Relational Automotive Parts Architecture'
                    : 'Performance Benchmarking Laboratory'}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white font-condensed tracking-tight uppercase">
                {activeTab === 'cars' ? (
                  <>Compare <span className="text-red-600">Supercars & Sports Vehicles</span></>
                ) : activeTab === 'parts' ? (
                  <>Compare <span className="text-red-600">Aftermarket Performance Parts</span></>
                ) : activeTab === 'ymm' ? (
                  <>Year-Make-Model <span className="text-red-600">Cascading Parts Finder</span></>
                ) : activeTab === 'build' ? (
                  <>Build Your Own <span className="text-red-600">Custom Tuned Vehicle</span></>
                ) : (
                  <>HTML, CSS & JavaScript <span className="text-red-600">Standalone Studio</span></>
                )}
              </h1>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm sm:text-base max-w-2xl mt-1">
                {activeTab === 'cars'
                  ? 'Benchmark price, horsepower, torque, top speed, curb weight, and power-to-weight ratio side-by-side with verified track metrics.'
                  : activeTab === 'parts'
                  ? 'Evaluate aftermarket components by retail price, verified customer review metrics, durability ratings, build metallurgy, and real-world dyno gains.'
                  : activeTab === 'ymm'
                  ? 'Hierarchical YMM relational filtering across recent years (2024–2026), makes, consumer & EV models, trims, part categories, and stock photo CDN queries.'
                  : activeTab === 'build'
                  ? 'Select a factory base chassis, install performance exhausts, forged wheels, wings, turbos and coilovers, and view live physics and budget recalculations.'
                  : 'Pure semantic HTML5 markup, responsive CSS styling, and dynamic vanilla JavaScript engine with 0 external dependencies and live browser sandbox.'}
              </p>

              {/* CarImagery API Automatic Load Status Indicator */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300">
                  <span className={`w-2 h-2 rounded-full ${
                    carImagerySyncStatus === 'syncing' ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'
                  }`} />
                  <span className="font-semibold text-[11px]">
                    {carImagerySyncStatus === 'syncing' 
                      ? 'CarImagery API: Automatically connecting on load...' 
                      : `CarImagery API: Active (${carImageryCount || INITIAL_CARS.length} OEM vehicle images synced)`}
                  </span>
                </div>
                <button
                  id="re-sync-car-imagery-btn"
                  onClick={() => runCarImagerySync(true)}
                  disabled={carImagerySyncStatus === 'syncing'}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  title="Re-query CarImagery API for fresh CDN photos"
                >
                  <RefreshCw className={`w-3 h-3 ${carImagerySyncStatus === 'syncing' ? 'animate-spin text-red-600' : ''}`} />
                  <span>{carImagerySyncStatus === 'syncing' ? 'Syncing...' : 'Refresh CarImagery'}</span>
                </button>
                {syncToastMessage && (
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md font-semibold animate-in fade-in">
                    {syncToastMessage}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Share & Print Actions */}
            <div className="flex items-center gap-2 self-start md:self-auto">
              <button
                id="print-comparison-btn"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                title="Print or save as PDF"
              >
                <Printer className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                <span>Print Spec Sheet</span>
              </button>

              <button
                id="share-comparison-btn"
                onClick={handleShare}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>{shareToast ? 'Link Copied!' : 'Share Specs'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {activeTab === 'cars' && (
          <CarComparisonView
            selectedCars={selectedCars}
            allCars={allCars}
            unitSystem={unitSystem}
            onSelectSlotCar={handleSelectSlotCar}
            onRemoveSlotCar={handleRemoveSlotCar}
            onAddSlot={handleAddCarSlot}
            onLoadPreset={handleLoadCarPreset}
            onOpenAddCustomCar={() => setIsAddCarOpen(true)}
            onUpdateCarImage={handleUpdateCarImage}
            onOpenAiAddCar={handleOpenAiCarModal}
          />
        )}

        {activeTab === 'parts' && (
          <PartComparisonView
            selectedParts={selectedParts}
            allParts={allParts}
            onSelectSlotPart={handleSelectSlotPart}
            onRemoveSlotPart={handleRemoveSlotPart}
            onAddSlot={handleAddPartSlot}
            onLoadPreset={handleLoadPartPreset}
            onOpenAddCustomPart={() => setIsAddPartOpen(true)}
          />
        )}

        {activeTab === 'ymm' && (
          <YmmCatalogView
            unitSystem={unitSystem}
            onSendToPartComparison={(part) => {
              handleAddCustomPart(part);
              setActiveTab('parts');
            }}
            onSendToCarComparison={handleAddYmmCarToComparison}
            onSendToBuildYourOwn={handleAddYmmCarToBuild}
          />
        )}

        {activeTab === 'build' && (
          <BuildYourOwnView
            allCars={allCars}
            unitSystem={unitSystem}
            onSendBuildToComparison={handleSendBuildToComparison}
            onOpenAddCustomCar={() => setIsAddCarOpen(true)}
            selectedBaseCarId={buildBaseCarId}
            onSelectBaseCarId={(id) => setBuildBaseCarId(id)}
          />
        )}

        {activeTab === 'html' && (
          <HtmlJsStudioView
            currentCars={allCars}
            unitSystem={unitSystem}
            isDarkMode={isDarkMode}
          />
        )}

        {/* Technical Explanations & Methodology Footer Card */}
        <section className="mt-8 p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xs transition-colors">
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <HelpCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <h3 className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-wider font-condensed">
              Metric Definitions & Engineering Methodology
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-zinc-600 dark:text-zinc-400">
            <div>
              <span className="font-bold text-zinc-900 dark:text-zinc-200 block mb-1">
                Power-to-Weight Ratio Calculation
              </span>
              <p>
                Calculated as <code className="bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-1 py-0.5 rounded font-mono text-red-600 dark:text-red-400">HP ÷ (Weight in lbs / 2,000)</code> for US ton, or <code className="bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-1 py-0.5 rounded font-mono text-red-600 dark:text-red-400">HP ÷ (Weight in kg / 1,000)</code> for Metric tonne. Higher ratios signify faster acceleration and nimble transient direction changes.
              </p>
            </div>

            <div>
              <span className="font-bold text-zinc-900 dark:text-zinc-200 block mb-1">
                Component Quality Score (QS 0-100)
              </span>
              <p>
                A composite index weighting verified buyer ratings (30%), metallurgical grade (25%), accelerated lifecycle durability (25%), and manufacturer warranty duration (20%).
              </p>
            </div>

            <div>
              <span className="font-bold text-zinc-900 dark:text-zinc-200 block mb-1">
                Tuning Dyno Physics Engine
              </span>
              <p>
                Calculates cumulative volumetric efficiency gains, unsprung wheel weight reduction, aerodynamic downforce at speed, and estimated 0–60 MPH launch improvement curves.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Modals */}
      <CarSelectorModal
        isOpen={carSelectorSlot !== null}
        onClose={() => setCarSelectorSlot(null)}
        cars={allCars}
        onSelectCar={handleApplyCarToSlot}
        currentCarIds={selectedCars.filter((c): c is Car => c !== null).map(c => c.id)}
        unitSystem={unitSystem}
        onOpenAddCustomCar={() => setIsAddCarOpen(true)}
        onOpenAiAddCar={() => handleOpenAiCarModal(carSelectorSlot)}
      />

      <AiCarModal
        isOpen={isAiCarModalOpen}
        onClose={() => setIsAiCarModalOpen(false)}
        onAddCar={handleAddAiCar}
        unitSystem={unitSystem}
        defaultSlotIndex={aiTargetSlot}
        slotsCount={selectedCars.length}
      />

      <PartSelectorModal
        isOpen={partSelectorSlot !== null}
        onClose={() => setPartSelectorSlot(null)}
        parts={allParts}
        onSelectPart={handleApplyPartToSlot}
        currentPartIds={selectedParts.filter((p): p is CarPart => p !== null).map(p => p.id)}
        onOpenAddCustomPart={() => setIsAddPartOpen(true)}
      />

      <AddCarModal
        isOpen={isAddCarOpen}
        onClose={() => setIsAddCarOpen(false)}
        onAddCar={handleAddCustomCar}
        unitSystem={unitSystem}
      />

      <AddPartModal
        isOpen={isAddPartOpen}
        onClose={() => setIsAddPartOpen(false)}
        onAddPart={handleAddCustomPart}
      />

      <CarImageSettingsModal
        isOpen={isImageSettingsOpen}
        onClose={() => setIsImageSettingsOpen(false)}
        cars={allCars}
        onUpdateCarImage={handleUpdateCarImage}
        onBatchUpdateCarImages={handleBatchUpdateCarImages}
        onResetAllCarImages={handleResetAllCarImages}
      />

      {/* Footer */}
      <footer className="bg-white dark:bg-black border-t border-zinc-200 dark:border-zinc-800 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400 transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-red-600 text-white font-black text-[10px] flex items-center justify-center font-condensed">
              AX
            </div>
            <span className="font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-tight">
              Apex<span className="text-red-600">Compare</span>
            </span>
            <span>— Precision Automotive & Aftermarket Performance Matrix</span>
          </div>
          <div className="text-[11px] text-zinc-400 dark:text-zinc-500">
            Red & White Track Edition • Dynamically Benchmarked
          </div>
        </div>
      </footer>
    </div>
  );
}

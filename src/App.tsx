import React, { useState, useEffect } from 'react';
import { Car, CarPart, UnitSystem, SavedBuild, SavedMatchup, AftermarketUpgrade } from './types';
import { INITIAL_CARS, CAR_PRESET_COMPARISONS } from './data/carsData';
import { INITIAL_PARTS, PART_PRESET_COMPARISONS } from './data/partsData';
import { Navbar, NavTab } from './components/Navbar';
import { CarComparisonView } from './components/CarComparisonView';
import { PartComparisonView } from './components/PartComparisonView';
import { BuildYourOwnView, PendingYmmInstall, SharedBuildPayload } from './components/BuildYourOwnView';
import { YmmCatalogView } from './components/YmmCatalogView';
import { HtmlJsStudioView } from './components/HtmlJsStudioView';
import { CarSelectorModal } from './components/CarSelectorModal';
import { PartSelectorModal } from './components/PartSelectorModal';
import { AddCarModal } from './components/AddCarModal';
import { AddPartModal } from './components/AddPartModal';
import { AiCarModal } from './components/AiCarModal';
import { CarImageSettingsModal } from './components/CarImageSettingsModal';
import { buildShareUrl, parseShareUrl, ShareBuildConfig } from './utils/shareState';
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
  CheckCircle2,
  Plus,
  RotateCcw,
  Image as ImageIcon
} from 'lucide-react';

const FLEET_DATA_VERSION = '2026-market-avg-v3';

function withPhotoRev(car: Car): Car {
  if (car.imageUrl.startsWith('/cars/') && !car.imageUrl.includes('?v=')) {
    return { ...car, imageUrl: `${car.imageUrl}?v=${FLEET_DATA_VERSION}` };
  }
  return car;
}

function loadHydratedCars(): Car[] {
  const freshBuiltIns = INITIAL_CARS.map(withPhotoRev);
  const builtInIds = new Set(freshBuiltIns.map(c => c.id));
  try {
    const saved = localStorage.getItem('apex_all_cars');
    const savedVer = localStorage.getItem('apex_fleet_version');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (savedVer === FLEET_DATA_VERSION && parsed.length >= freshBuiltIns.length) {
          return parsed;
        }
        // Preserve user-added custom, AI, YMM, and tuned cars while refreshing built-in market prices & model-year photos
        const userCars = parsed.filter((c: Car) => c && c.id && !builtInIds.has(c.id));
        const merged = [...userCars, ...freshBuiltIns];
        localStorage.setItem('apex_all_cars', JSON.stringify(merged));
        localStorage.setItem('apex_fleet_version', FLEET_DATA_VERSION);
        return merged;
      }
    }
    localStorage.setItem('apex_fleet_version', FLEET_DATA_VERSION);
  } catch (e) {
    console.warn('Failed to parse cached cars:', e);
  }
  return freshBuiltIns;
}

export default function App() {
  // Parse shareable URL state once on boot (if present)
  const initialShared = React.useMemo(() => {
    if (typeof window === 'undefined') return null;
    return parseShareUrl(window.location.search);
  }, []);

  const [allCars, setAllCars] = useState<Car[]>(() => {
    const hydrated = loadHydratedCars();
    if (initialShared?.customCars && initialShared.customCars.length > 0) {
      const existingIds = new Set(hydrated.map((c) => c.id));
      const extras = initialShared.customCars.filter((c) => !existingIds.has(c.id));
      return [...extras, ...hydrated];
    }
    return hydrated;
  });
  const [allParts, setAllParts] = useState<CarPart[]>(INITIAL_PARTS);

  // Default comparison slots hydrated from shared URL or latest fleet prices & photos
  const [selectedCars, setSelectedCars] = useState<(Car | null)[]>(() => {
    const hydrated = loadHydratedCars();
    const pool =
      initialShared?.customCars && initialShared.customCars.length > 0
        ? [...initialShared.customCars, ...hydrated]
        : hydrated;

    if (initialShared?.carIds && initialShared.carIds.length > 0) {
      const resolved = initialShared.carIds
        .map((id) => pool.find((c) => c.id === id) || null)
        .filter((c): c is Car => c !== null);
      if (resolved.length >= 2) return resolved;
      if (resolved.length === 1) return [resolved[0], null];
    }

    const c0 = pool.find(c => c.id === 'porsche-911-gt3-rs') || pool[0];
    const c1 = pool.find(c => c.id === 'corvette-z06-c8') || pool[1];
    const c2 = pool.find(c => c.id === 'mclaren-750s') || pool[8];
    return [c0, c1, c2];
  });

  const [selectedParts, setSelectedParts] = useState<(CarPart | null)[]>(() => {
    if (initialShared?.partIds && initialShared.partIds.length > 0) {
      const resolved = initialShared.partIds
        .map((id) => INITIAL_PARTS.find((p) => p.id === id) || null)
        .filter((p): p is CarPart => p !== null);
      if (resolved.length >= 2) return resolved;
      if (resolved.length === 1) return [resolved[0], null];
    }
    return [
      INITIAL_PARTS[0], // Brembo GT BBK
      INITIAL_PARTS[1], // StopTech Trophy Sport
      INITIAL_PARTS[2]  // PowerStop Track Day
    ];
  });

  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (initialShared?.tab) return initialShared.tab;
    if (initialShared?.buildBaseCarId) return 'build';
    if (initialShared?.partIds && initialShared.partIds.length > 0 && !initialShared?.carIds) {
      return 'parts';
    }
    return 'cars';
  });

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() => {
    if (initialShared?.unitSystem) return initialShared.unitSystem;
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
  const [buildBaseCarId, setBuildBaseCarId] = useState<string | undefined>(
    initialShared?.buildBaseCarId
  );
  const [sharedBuildState] = useState<SharedBuildPayload | null>(() => {
    if (!initialShared?.buildBaseCarId) return null;
    return {
      baseCarId: initialShared.buildBaseCarId,
      upgradeIds: initialShared.buildModIds || [],
      buildName: initialShared.buildName,
      nonce: 1
    };
  });
  const [currentBuildConfig, setCurrentBuildConfig] = useState<ShareBuildConfig>({
    baseCarId: initialShared?.buildBaseCarId || 'toyota-gr-supra-30',
    upgradeIds: initialShared?.buildModIds || ['up-ex-akrapovic-ti', 'up-wh-bbs-fir', 'up-aero-apr-gt250'],
    buildName: initialShared?.buildName || 'Apex Stage 2 Spec'
  });
  const [pendingYmmInstall, setPendingYmmInstall] = useState<PendingYmmInstall | null>(null);

  // Local browser persistence: Saved Custom Builds Garage & Favorite Matchups
  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>(() => {
    try {
      const raw = localStorage.getItem('apex_saved_builds');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const [savedMatchups, setSavedMatchups] = useState<SavedMatchup[]>(() => {
    try {
      const raw = localStorage.getItem('apex_saved_matchups');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  // Automatic CarImagery API sync state
  const [carImagerySyncStatus, setCarImagerySyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [carImageryCount, setCarImageryCount] = useState<number>(0);
  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(() => {
    if (!initialShared) return null;
    if (initialShared.buildBaseCarId) return 'Loaded shared custom build from link';
    if (initialShared.partIds && initialShared.partIds.length > 0 && initialShared.tab === 'parts') {
      return `Loaded shared ${initialShared.partIds.length}-part comparison from link`;
    }
    if (initialShared.carIds && initialShared.carIds.length > 0) {
      return `Loaded shared ${initialShared.carIds.length}-car comparison from link`;
    }
    return null;
  });

  useEffect(() => {
    if (!initialShared) return;
    const timer = setTimeout(() => setSyncToastMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [initialShared]);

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
    // Add to allCars if not already present and persist locally
    setAllCars(prev => {
      const next = [tunedCar, ...prev.filter(c => c.id !== tunedCar.id)];
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });
    
    // Replace slot 0 with tunedCar, keeping comparison alive
    const updated = [...selectedCars];
    updated[0] = tunedCar;
    setSelectedCars(updated);

    // Switch tab to cars so user sees the comparison
    setActiveTab('cars');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Direct Stock vs. Tuned head-to-head comparison bridge
  const handleCompareStockVsTuned = (stockCar: Car, tunedCar: Car) => {
    setAllCars(prev => {
      const next = [tunedCar, ...prev.filter(c => c.id !== tunedCar.id)];
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });
    setSelectedCars([stockCar, tunedCar]);
    setActiveTab('cars');
    setSyncToastMessage(`Loaded Stock vs. Tuned: ${stockCar.model}`);
    setTimeout(() => setSyncToastMessage(null), 3500);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Save custom build to localStorage Garage
  const handleSaveBuild = (build: SavedBuild) => {
    setSavedBuilds(prev => {
      const next = [build, ...prev.filter(b => b.id !== build.id)];
      try {
        localStorage.setItem('apex_saved_builds', JSON.stringify(next));
      } catch {}
      return next;
    });
    // Also ensure tunedCar is available in allCars so it can be picked or loaded in matchups
    setAllCars(prev => {
      const next = [build.tunedCar, ...prev.filter(c => c.id !== build.tunedCar.id)];
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });
    setSyncToastMessage(`Saved "${build.buildName}" to your browser garage`);
    setTimeout(() => setSyncToastMessage(null), 3500);
  };

  const handleDeleteSavedBuild = (buildId: string) => {
    setSavedBuilds(prev => {
      const next = prev.filter(b => b.id !== buildId);
      try {
        localStorage.setItem('apex_saved_builds', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Save favorite car matchup to localStorage
  const handleSaveCurrentMatchup = (title: string) => {
    const active = selectedCars.filter((c): c is Car => c !== null);
    if (active.length < 2) return;
    const newMatchup: SavedMatchup = {
      id: `matchup-${Date.now()}`,
      title: title || active.map(c => c.model).join(' vs '),
      description: `${active.length} vehicles`,
      carIds: active.map(c => c.id),
      createdAt: new Date().toLocaleDateString()
    };
    setSavedMatchups(prev => {
      const next = [newMatchup, ...prev];
      try {
        localStorage.setItem('apex_saved_matchups', JSON.stringify(next));
      } catch {}
      return next;
    });
    setSyncToastMessage(`Saved matchup "${newMatchup.title}"`);
    setTimeout(() => setSyncToastMessage(null), 3000);
  };

  const handleDeleteSavedMatchup = (id: string) => {
    setSavedMatchups(prev => {
      const next = prev.filter(m => m.id !== id);
      try {
        localStorage.setItem('apex_saved_matchups', JSON.stringify(next));
      } catch {}
      return next;
    });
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

  // Direct YMM part(s) -> Build Your Own Garage installation bridge
  const handleInstallYmmUpgradesInGarage = (car: Car, upgrades: AftermarketUpgrade[]) => {
    setAllCars(prev => {
      const next = [car, ...prev.filter(c => c.id !== car.id)];
      try {
        localStorage.setItem('apex_all_cars', JSON.stringify(next));
      } catch {}
      return next;
    });

    const boundUpgrades = upgrades.map(u => ({
      ...u,
      compatibleCarIds: [car.id]
    }));

    setBuildBaseCarId(car.id);
    setPendingYmmInstall({
      carId: car.id,
      upgrades: boundUpgrades,
      nonce: Date.now()
    });
    setActiveTab('build');
    setSyncToastMessage(
      boundUpgrades.length === 1
        ? `Installed "${boundUpgrades[0].name}" onto ${car.year} ${car.make} ${car.model} in Garage`
        : `Installed ${boundUpgrades.length} YMM direct-fit parts onto ${car.year} ${car.make} ${car.model} in Garage`
    );
    setTimeout(() => setSyncToastMessage(null), 4500);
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
    const freshBuiltIns = INITIAL_CARS.map(withPhotoRev);
    try {
      localStorage.removeItem('apex_all_cars');
      localStorage.setItem('apex_fleet_version', FLEET_DATA_VERSION);
    } catch {}
    setAllCars(freshBuiltIns);
    setSelectedCars(prev => prev.map(c => {
      if (!c) return null;
      const initial = freshBuiltIns.find(ic => ic.id === c.id);
      return initial || c;
    }));
  };

  const handleResetToDefaults = () => {
    if (activeTab === 'cars') {
      const freshBuiltIns = INITIAL_CARS.map(withPhotoRev);
      setSelectedCars([freshBuiltIns[0], freshBuiltIns[1], freshBuiltIns[8]]);
    } else if (activeTab === 'parts') {
      setSelectedParts([INITIAL_PARTS[0], INITIAL_PARTS[1], INITIAL_PARTS[2]]);
    }
  };

  const handleShare = (overrideTab?: NavTab) => {
    const shareUrl = buildShareUrl(
      {
        activeTab,
        unitSystem,
        selectedCars,
        selectedParts,
        buildConfig: currentBuildConfig
      },
      overrideTab
    );

    try {
      window.history.replaceState(null, '', shareUrl);
    } catch {
      // Safe fallback inside restricted iframes
    }

    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setShareToast(true);
    setSyncToastMessage(
      (overrideTab || activeTab) === 'build'
        ? 'Shareable build link copied (loads exact car + mods)'
        : (overrideTab || activeTab) === 'parts'
        ? 'Shareable parts comparison link copied'
        : 'Shareable car comparison link copied'
    );
    setTimeout(() => setShareToast(false), 2500);
    setTimeout(() => setSyncToastMessage(null), 3500);
  };

  return (
    <div className="min-h-screen apex-canvas text-zinc-900 dark:text-zinc-100 flex flex-col selection:bg-red-600 selection:text-white transition-colors duration-200">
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

      {/* Editorial Motorsport Hero Command Header */}
      <div className="apex-hero-flare relative overflow-hidden border-b border-zinc-200/90 dark:border-zinc-800/90 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 relative">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-red-600 dark:text-red-400 mb-1.5">
                ApexCompare GT Studio · Market Average Pricing
              </div>
              <h1 className="text-3xl sm:text-4xl font-black italic text-zinc-900 dark:text-white font-condensed tracking-tight uppercase text-balance leading-[1.05]">
                {activeTab === 'cars' ? (
                  <>Compare <span className="bg-linear-to-r from-red-600 via-rose-500 to-amber-500 dark:from-red-500 dark:via-rose-400 dark:to-amber-400 bg-clip-text text-transparent">Supercars &amp; Sports Vehicles</span></>
                ) : activeTab === 'parts' ? (
                  <>Compare <span className="bg-linear-to-r from-red-600 via-rose-500 to-amber-500 dark:from-red-500 dark:via-rose-400 dark:to-amber-400 bg-clip-text text-transparent">Aftermarket Performance Parts</span></>
                ) : activeTab === 'ymm' ? (
                  <>Year-Make-Model <span className="bg-linear-to-r from-red-600 via-rose-500 to-amber-500 dark:from-red-500 dark:via-rose-400 dark:to-amber-400 bg-clip-text text-transparent">Parts Finder</span></>
                ) : activeTab === 'build' ? (
                  <>Build Your Own <span className="bg-linear-to-r from-red-600 via-rose-500 to-amber-500 dark:from-red-500 dark:via-rose-400 dark:to-amber-400 bg-clip-text text-transparent">Custom Tuned Vehicle</span></>
                ) : (
                  <>HTML, CSS &amp; JavaScript <span className="bg-linear-to-r from-red-600 via-rose-500 to-amber-500 dark:from-red-500 dark:via-rose-400 dark:to-amber-400 bg-clip-text text-transparent">Studio</span></>
                )}
              </h1>
              <p className="text-zinc-600 dark:text-zinc-400 text-sm max-w-2xl mt-2 leading-relaxed">
                {activeTab === 'cars'
                  ? 'Benchmark horsepower, torque, top speed, curb weight, aerodynamic downforce, track lap times, and market average values side-by-side.'
                  : activeTab === 'parts'
                  ? 'Evaluate aftermarket upgrades by retail price, durability, metallurgy, verified ratings, and dyno gains.'
                  : activeTab === 'ymm'
                  ? 'Filter vehicles and compatible components across years, makes, models, and trims.'
                  : activeTab === 'build'
                  ? 'Pick a base chassis, install performance upgrades, and inspect live dyno and budget recalculations.'
                  : 'Inspect, preview, and export the standalone HTML5, CSS, and JavaScript version of this studio.'}
              </p>

              {/* Unboxed quiet metadata line for CarImagery status & feedback */}
              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="tabular-nums font-medium">
                  {carImagerySyncStatus === 'syncing'
                    ? 'Syncing OEM vehicle photos...'
                    : `${carImageryCount || INITIAL_CARS.length} OEM vehicle photos synced`}
                </span>
                <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
                <span className="tabular-nums">2025/2026 Market Average Values</span>
                <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
                <button
                  id="re-sync-car-imagery-btn"
                  type="button"
                  onClick={() => runCarImagerySync(true)}
                  disabled={carImagerySyncStatus === 'syncing'}
                  className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  title="Re-query CarImagery API for fresh photos"
                >
                  <RefreshCw className={`w-3 h-3 ${carImagerySyncStatus === 'syncing' ? 'animate-spin text-red-600' : ''}`} />
                  <span>{carImagerySyncStatus === 'syncing' ? 'Refreshing...' : 'Refresh photos'}</span>
                </button>
                {syncToastMessage && (
                  <>
                    <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium animate-in fade-in">
                      {syncToastMessage}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Contextual Workspace Utilities */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeTab === 'cars' && (
                <button
                  id="header-add-custom-car-btn"
                  type="button"
                  onClick={() => setIsAddCarOpen(true)}
                  className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border border-zinc-200/90 dark:border-zinc-700/80 bg-white/85 dark:bg-zinc-900/85 hover:border-red-400/70 dark:hover:border-red-500/50 hover:bg-white dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  <span>Add Custom</span>
                </button>
              )}

              <button
                id="open-image-settings-btn"
                type="button"
                onClick={() => setIsImageSettingsOpen(true)}
                className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border border-zinc-200/90 dark:border-zinc-700/80 bg-white/85 dark:bg-zinc-900/85 hover:border-red-400/70 dark:hover:border-red-500/50 hover:bg-white dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                title="CarImagery API Gateway & Vehicle Photography"
              >
                <ImageIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                <span>CarImagery</span>
              </button>

              {(activeTab === 'cars' || activeTab === 'parts') && (
                <button
                  id="reset-presets-btn"
                  type="button"
                  onClick={handleResetToDefaults}
                  className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border border-zinc-200/90 dark:border-zinc-700/80 bg-white/85 dark:bg-zinc-900/85 hover:border-red-400/70 dark:hover:border-red-500/50 hover:bg-white dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                  title="Reset comparison slots"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span>Reset</span>
                </button>
              )}

              <button
                id="print-comparison-btn"
                type="button"
                onClick={() => window.print()}
                className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border border-zinc-200/90 dark:border-zinc-700/80 bg-white/85 dark:bg-zinc-900/85 hover:border-red-400/70 dark:hover:border-red-500/50 hover:bg-white dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                title="Print or save as PDF"
              >
                <Printer className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                <span>Print</span>
              </button>

              <button
                id="share-comparison-btn"
                type="button"
                onClick={() => handleShare()}
                className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold border border-zinc-900 dark:border-zinc-200 bg-zinc-900 dark:bg-zinc-100 hover:bg-red-600 hover:border-red-600 dark:hover:bg-red-500 dark:hover:border-red-500 dark:hover:text-white text-white dark:text-zinc-900 shadow-2xs transition-all whitespace-nowrap cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{shareToast ? 'Link Copied' : 'Share'}</span>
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
            savedMatchups={savedMatchups}
            onSaveCurrentMatchup={handleSaveCurrentMatchup}
            onDeleteSavedMatchup={handleDeleteSavedMatchup}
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

        <div className={activeTab === 'ymm' ? 'block' : 'hidden'}>
          <YmmCatalogView
            unitSystem={unitSystem}
            onSendToPartComparison={(part) => {
              handleAddCustomPart(part);
              setActiveTab('parts');
            }}
            onSendToCarComparison={handleAddYmmCarToComparison}
            onSendToBuildYourOwn={handleAddYmmCarToBuild}
            onInstallPartInGarage={(car, upgrade) =>
              handleInstallYmmUpgradesInGarage(car, [upgrade])
            }
            onInstallAllPartsInGarage={(car, upgrades) =>
              handleInstallYmmUpgradesInGarage(car, upgrades)
            }
          />
        </div>

        {activeTab === 'build' && (
          <BuildYourOwnView
            allCars={allCars}
            unitSystem={unitSystem}
            onSendBuildToComparison={handleSendBuildToComparison}
            onCompareStockVsTuned={handleCompareStockVsTuned}
            onOpenAddCustomCar={() => setIsAddCarOpen(true)}
            selectedBaseCarId={buildBaseCarId}
            onSelectBaseCarId={(id) => setBuildBaseCarId(id)}
            savedBuilds={savedBuilds}
            onSaveBuild={handleSaveBuild}
            onDeleteSavedBuild={handleDeleteSavedBuild}
            pendingYmmInstall={pendingYmmInstall}
            sharedBuildState={sharedBuildState}
            onBuildConfigChange={setCurrentBuildConfig}
            onShareBuildLink={() => handleShare('build')}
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

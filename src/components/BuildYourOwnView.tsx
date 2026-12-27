import React, { useState, useMemo } from 'react';
import { Car, AftermarketUpgrade, UpgradeCategory, UnitSystem, SavedBuild } from '../types';
import { TUNING_UPGRADES, BUILD_PRESET_PACKAGES } from '../data/tuningUpgradesData';
import { 
  formatCurrency, 
  calculatePowerToWeight, 
  formatPower, 
  formatTorque, 
  formatWeight,
  formatSpeed,
  formatDownforce
} from '../utils/calculations';
import { 
  Wrench, 
  Zap, 
  Scale, 
  DollarSign, 
  Flame, 
  Check, 
  Plus, 
  Gauge, 
  ArrowRight, 
  Star, 
  RotateCcw,
  Sparkles,
  ChevronDown,
  Search,
  X,
  Car as CarIcon,
  Filter,
  Bookmark,
  Trash2,
  GitCompare,
  FolderOpen,
  Share2
} from 'lucide-react';
import { DynoCurveChart } from './PerformanceAnalyticsPanel';
import { EngineAudioRevPanel } from './EngineAudioRevPanel';
import { getMatchingYmmUpgradesForCar } from '../utils/ymmPartToUpgrade';
import { calculateOwnershipCosts } from '../utils/ownershipCosts';
import { getAccuratePartImage } from '../utils/partImages';

export interface PendingYmmInstall {
  carId: string;
  upgrades: AftermarketUpgrade[];
  nonce: number;
}

export interface SharedBuildPayload {
  baseCarId: string;
  upgradeIds: string[];
  buildName?: string;
  nonce: number;
}

interface BuildYourOwnViewProps {
  allCars: Car[];
  unitSystem: UnitSystem;
  onSendBuildToComparison: (tunedCar: Car) => void;
  onCompareStockVsTuned?: (baseCar: Car, tunedCar: Car) => void;
  onOpenAddCustomCar?: () => void;
  selectedBaseCarId?: string;
  onSelectBaseCarId?: (id: string) => void;
  savedBuilds?: SavedBuild[];
  onSaveBuild?: (build: SavedBuild) => void;
  onDeleteSavedBuild?: (buildId: string) => void;
  pendingYmmInstall?: PendingYmmInstall | null;
  sharedBuildState?: SharedBuildPayload | null;
  onBuildConfigChange?: (config: { baseCarId: string; upgradeIds: string[]; buildName: string }) => void;
  onShareBuildLink?: () => void;
}

const formatLapFromSec = (totalSec: number): string => {
  if (!totalSec || totalSec <= 0) return 'N/A';
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(2);
  return `${mins}:${Number(secs) < 10 ? '0' : ''}${secs}`;
};

export const BuildYourOwnView: React.FC<BuildYourOwnViewProps> = ({
  allCars,
  unitSystem,
  onSendBuildToComparison,
  onCompareStockVsTuned,
  onOpenAddCustomCar,
  selectedBaseCarId,
  onSelectBaseCarId,
  savedBuilds = [],
  onSaveBuild,
  onDeleteSavedBuild,
  pendingYmmInstall = null,
  sharedBuildState = null,
  onBuildConfigChange,
  onShareBuildLink
}) => {
  // Default to the popular tuner car (Toyota GR Supra 3.0 or Corvette Z06)
  const defaultCar = allCars?.find(c => c.id === 'toyota-gr-supra-30') || allCars?.[0];
  const [selectedCarId, setSelectedCarId] = useState<string>(
    sharedBuildState?.baseCarId || selectedBaseCarId || defaultCar?.id || ''
  );
  const [installedUpgradeIds, setInstalledUpgradeIds] = useState<string[]>(
    sharedBuildState
      ? sharedBuildState.upgradeIds
      : ['up-ex-akrapovic-ti', 'up-wh-bbs-fir', 'up-aero-apr-gt250']
  );
  const [importedYmmUpgrades, setImportedYmmUpgrades] = useState<AftermarketUpgrade[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [includeLabor, setIncludeLabor] = useState<boolean>(true);
  const [buildName, setBuildName] = useState<string>(
    sharedBuildState?.buildName || 'Apex Stage 2 Spec'
  );
  const [editingBuildId, setEditingBuildId] = useState<string | null>(null);
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);
  const [savedNotification, setSavedNotification] = useState<boolean>(false);
  const [linkCopiedToast, setLinkCopiedToast] = useState<boolean>(false);
  const [showGarageLibrary, setShowGarageLibrary] = useState<boolean>(false);
  const lastHandledYmmNonceRef = React.useRef<number>(0);
  const lastHandledSharedNonceRef = React.useRef<number>(sharedBuildState?.nonce || 0);

  // Base Car Search & Filter State
  const [carSearchTerm, setCarSearchTerm] = useState<string>('');
  const [carCategoryFilter, setCarCategoryFilter] = useState<string>('All');
  const [isCarPickerOpen, setIsCarPickerOpen] = useState<boolean>(false);

  const baseCarCategories = [
    'All',
    'Supercar',
    'Sports Car',
    'Track Special',
    'Muscle',
    'Performance Sedan',
    'Hot Hatch',
    'Electric/EV'
  ];

  // Sync selectedCarId if selectedBaseCarId prop or allCars updates
  React.useEffect(() => {
    if (selectedBaseCarId && allCars.some(c => c.id === selectedBaseCarId)) {
      setSelectedCarId(selectedBaseCarId);
      return;
    }
    if (allCars && allCars.length > 0) {
      if (!selectedCarId || !allCars.some(c => c.id === selectedCarId)) {
        const found = allCars.find(c => c.id === 'toyota-gr-supra-30') || allCars[0];
        if (found) setSelectedCarId(found.id);
      }
    }
  }, [allCars, selectedCarId, selectedBaseCarId]);

  // Handle incoming YMM part installation from YmmCatalogView
  React.useEffect(() => {
    if (!pendingYmmInstall || pendingYmmInstall.nonce === lastHandledYmmNonceRef.current) return;
    lastHandledYmmNonceRef.current = pendingYmmInstall.nonce;

    const { carId, upgrades } = pendingYmmInstall;
    if (carId && allCars.some(c => c.id === carId)) {
      const switchingCar = carId !== selectedCarId;
      setSelectedCarId(carId);
      setImportedYmmUpgrades(prev => {
        const existingIds = new Set(prev.map(u => u.id));
        const additions = upgrades.filter(u => !existingIds.has(u.id));
        return [...additions, ...prev];
      });
      setInstalledUpgradeIds(prev => {
        const base = switchingCar ? [] : prev;
        const merged = new Set([...base, ...upgrades.map(u => u.id)]);
        return Array.from(merged);
      });
      if (switchingCar) {
        const targetCar = allCars.find(c => c.id === carId);
        if (targetCar) {
          setBuildName(`${targetCar.model} YMM Spec`);
        }
        setEditingBuildId(null);
      }
      setActiveCategory('YMM Direct-Fit');
    }
  }, [pendingYmmInstall, allCars, selectedCarId]);

  // Apply shared build state from URL if updated
  React.useEffect(() => {
    if (!sharedBuildState || sharedBuildState.nonce === lastHandledSharedNonceRef.current) return;
    lastHandledSharedNonceRef.current = sharedBuildState.nonce;
    if (sharedBuildState.baseCarId && allCars.some(c => c.id === sharedBuildState.baseCarId)) {
      setSelectedCarId(sharedBuildState.baseCarId);
    }
    setInstalledUpgradeIds(sharedBuildState.upgradeIds);
    if (sharedBuildState.buildName) {
      setBuildName(sharedBuildState.buildName);
    }
  }, [sharedBuildState, allCars]);

  // Report live build config upward for exact shareable URLs
  React.useEffect(() => {
    if (onBuildConfigChange && selectedCarId) {
      onBuildConfigChange({
        baseCarId: selectedCarId,
        upgradeIds: installedUpgradeIds,
        buildName
      });
    }
  }, [selectedCarId, installedUpgradeIds, buildName, onBuildConfigChange]);

  const baseCar = useMemo(() => {
    return allCars?.find(c => c.id === selectedCarId) || allCars?.[0];
  }, [allCars, selectedCarId]);

  // Direct-fit YMM catalog parts automatically matched to the currently selected vehicle
  const vehicleMatchedYmmUpgrades = useMemo(() => {
    return getMatchingYmmUpgradesForCar(baseCar);
  }, [baseCar]);

  // Combined catalog of general tuning upgrades + vehicle-matched YMM parts + explicitly imported YMM parts
  const allAvailableUpgrades = useMemo(() => {
    const map = new Map<string, AftermarketUpgrade>();
    importedYmmUpgrades.forEach(u => map.set(u.id, u));
    vehicleMatchedYmmUpgrades.forEach(u => {
      if (!map.has(u.id)) map.set(u.id, u);
    });
    TUNING_UPGRADES.forEach(u => {
      if (!map.has(u.id)) map.set(u.id, u);
    });
    return Array.from(map.values());
  }, [importedYmmUpgrades, vehicleMatchedYmmUpgrades]);

  // Filter base cars by search term and category
  const filteredBaseCars = useMemo(() => {
    return allCars.filter(car => {
      const matchesCategory = carCategoryFilter === 'All' || car.category === carCategoryFilter;
      if (!matchesCategory) return false;
      if (!carSearchTerm.trim()) return true;
      const term = carSearchTerm.toLowerCase().trim();
      const searchable = `${car.year} ${car.make} ${car.model} ${car.trim} ${car.engine} ${car.drivetrain} ${car.category} ${car.hp}hp`.toLowerCase();
      return searchable.includes(term);
    });
  }, [allCars, carSearchTerm, carCategoryFilter]);

  // Mouse wheel sideways scroll utility
  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  const installedUpgrades = useMemo(() => {
    return allAvailableUpgrades.filter(u => installedUpgradeIds.includes(u.id));
  }, [allAvailableUpgrades, installedUpgradeIds]);

  // Calculate cumulative metric changes
  const metricsDelta = useMemo(() => {
    if (!baseCar) {
      return {
        hpGain: 0,
        torqueGain: 0,
        weightDelta: 0,
        downforceLbs: 0,
        partsCost: 0,
        laborCost: 0,
        totalCost: 0,
        tunedHp: 0,
        tunedTorque: 0,
        tunedWeight: 0,
        tuned060: 0,
        basePowerToWeight: { hpPerTon: 0, unitLabel: '', weightPerHp: 0, weightUnitLabel: '' },
        tunedPowerToWeight: { hpPerTon: 0, unitLabel: '', weightPerHp: 0, weightUnitLabel: '' }
      };
    }

    let hpGain = 0;
    let torqueGain = 0;
    let weightDelta = 0;
    let downforceLbs = 0;
    let partsCost = 0;

    installedUpgrades.forEach(u => {
      hpGain += u.hpDelta;
      torqueGain += u.torqueDelta;
      weightDelta += u.weightDelta;
      if (u.downforceDeltaLbs) downforceLbs += u.downforceDeltaLbs;
      partsCost += u.price;
    });

    const laborCost = includeLabor ? Math.round(installedUpgrades.length * 350) : 0;
    const totalCost = baseCar.price + partsCost + laborCost;

    const tunedHp = baseCar.hp + hpGain;
    const tunedTorque = baseCar.torque + torqueGain;
    const tunedWeight = Math.max(2000, baseCar.weight + weightDelta);

    // Dynamic 0-60, quarter mile, top speed, downforce & lap time estimation
    const basePwrRatio = baseCar.hp / (baseCar.weight / 2000);
    const tunedPwrRatio = tunedHp / (tunedWeight / 2000);
    const ratioMultiplier = Math.min(1.45, Math.max(0.85, tunedPwrRatio / basePwrRatio));
    const tuned060 = Math.max(1.8, +(baseCar.acceleration060 / Math.sqrt(ratioMultiplier)).toFixed(2));
    const tunedQuarterMile = Math.max(8.4, +(baseCar.quarterMile / Math.pow(ratioMultiplier, 0.36)).toFixed(2));
    const tunedMaxSpeed = Math.round(baseCar.maxSpeed + Math.min(28, hpGain * 0.085));
    const tunedDownforce = (baseCar.downforce || 0) + downforceLbs;

    // Lap time improvement scales with power-to-weight gain and added aero downforce
    const aeroLapGainSec = Math.min(9, downforceLbs / 95);
    const pwrLapGainSec = Math.max(0, (ratioMultiplier - 1) * 32);
    const tunedLapSeconds =
      baseCar.lapTimeSeconds > 0
        ? Math.max(385, Number((baseCar.lapTimeSeconds - pwrLapGainSec - aeroLapGainSec).toFixed(2)))
        : 0;

    const tunedPowerToWeight = calculatePowerToWeight(tunedHp, tunedWeight, unitSystem);
    const basePowerToWeight = calculatePowerToWeight(baseCar.hp, baseCar.weight, unitSystem);

    return {
      hpGain,
      torqueGain,
      weightDelta,
      downforceLbs,
      partsCost,
      laborCost,
      totalCost,
      tunedHp,
      tunedTorque,
      tunedWeight,
      tuned060,
      tunedQuarterMile,
      tunedMaxSpeed,
      tunedDownforce,
      tunedLapSeconds,
      tunedLapTime: formatLapFromSec(tunedLapSeconds),
      basePowerToWeight,
      tunedPowerToWeight
    };
  }, [baseCar, installedUpgrades, includeLabor, unitSystem]);

  // Build current Car snapshot for live Stock vs. Tuned dyno & exports
  const currentTunedCar: Car | null = useMemo(() => {
    if (!baseCar) return null;
    const cleanBuildTitle = buildName.trim() || 'Custom Tuned Spec';
    return {
      ...baseCar,
      id: editingBuildId ? `tuned-${editingBuildId}` : `tuned-${baseCar.id}`,
      model: `${baseCar.model} (${cleanBuildTitle})`,
      trim: `${cleanBuildTitle} · ${installedUpgrades.length} Upgrades`,
      price: metricsDelta.totalCost,
      hp: metricsDelta.tunedHp,
      torque: metricsDelta.tunedTorque,
      weight: metricsDelta.tunedWeight,
      acceleration060: metricsDelta.tuned060,
      quarterMile: metricsDelta.tunedQuarterMile,
      maxSpeed: metricsDelta.tunedMaxSpeed,
      downforce: metricsDelta.tunedDownforce,
      lapTimeSeconds: metricsDelta.tunedLapSeconds,
      lapTime: metricsDelta.tunedLapTime,
      badge: 'Custom Tuned Build',
      description: `Custom build based on ${baseCar.year} ${baseCar.make} ${baseCar.model}. Upgraded with ${
        installedUpgrades.length > 0 ? installedUpgrades.map(u => u.name).join(', ') : 'factory baseline setup'
      }.`
    };
  }, [baseCar, buildName, editingBuildId, installedUpgrades, metricsDelta]);

  // Toggle upgrade installation
  const toggleUpgrade = (upgradeId: string) => {
    if (installedUpgradeIds.includes(upgradeId)) {
      setInstalledUpgradeIds(installedUpgradeIds.filter(id => id !== upgradeId));
    } else {
      setInstalledUpgradeIds([...installedUpgradeIds, upgradeId]);
    }
  };

  const applyPresetPackage = (upgradeIds: string[]) => {
    setInstalledUpgradeIds(upgradeIds);
  };

  const handleClearBuild = () => {
    setInstalledUpgradeIds([]);
    setEditingBuildId(null);
  };

  // Save current build to browser localStorage garage
  const handleSaveToGarage = () => {
    if (!baseCar || !currentTunedCar || !onSaveBuild) return;
    const buildId = editingBuildId || `build-${Date.now()}`;
    const cleanName = buildName.trim() || `${baseCar.model} Custom Build`;
    const installedCustomUpgrades = installedUpgrades.filter(u => u.source === 'ymm');
    const saved: SavedBuild = {
      id: buildId,
      buildName: cleanName,
      baseCarId: baseCar.id,
      baseCarName: `${baseCar.year} ${baseCar.make} ${baseCar.model}`,
      installedUpgradeIds: [...installedUpgradeIds],
      customUpgrades: installedCustomUpgrades.length > 0 ? installedCustomUpgrades : undefined,
      includeLabor,
      partsCost: metricsDelta.partsCost,
      laborCost: metricsDelta.laborCost,
      totalCost: metricsDelta.totalCost,
      createdAt: new Date().toLocaleDateString(),
      tunedCar: {
        ...currentTunedCar,
        id: `tuned-${buildId}`
      }
    };
    onSaveBuild(saved);
    setEditingBuildId(buildId);
    setSavedNotification(true);
    setShowGarageLibrary(true);
    setTimeout(() => setSavedNotification(false), 2500);
  };

  const handleLoadSavedBuild = (build: SavedBuild) => {
    setSelectedCarId(build.baseCarId);
    onSelectBaseCarId?.(build.baseCarId);
    if (build.customUpgrades && build.customUpgrades.length > 0) {
      setImportedYmmUpgrades(prev => {
        const existingIds = new Set(prev.map(u => u.id));
        const restored = build.customUpgrades!.filter(u => !existingIds.has(u.id));
        return [...restored, ...prev];
      });
    }
    setInstalledUpgradeIds([...build.installedUpgradeIds]);
    setIncludeLabor(build.includeLabor);
    setBuildName(build.buildName);
    setEditingBuildId(build.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Convert tuned build into a Car and push into comparison
  const handleExportToComparison = () => {
    if (!baseCar || !currentTunedCar) return;
    const tunedCar: Car = {
      ...currentTunedCar,
      id: `tuned-${baseCar.id}-${Date.now()}`
    };

    onSendBuildToComparison(tunedCar);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  const handleCompareStockVsTunedClick = (stock: Car, tuned: Car) => {
    if (onCompareStockVsTuned) {
      onCompareStockVsTuned(stock, { ...tuned, id: tuned.id || `tuned-${stock.id}-${Date.now()}` });
    } else {
      onSendBuildToComparison(tuned);
    }
  };

  const ymmUpgradesForActiveCar = useMemo(() => {
    if (!baseCar) return [];
    return allAvailableUpgrades.filter(
      u => u.source === 'ymm' && (u.compatibleCarIds.includes('all') || u.compatibleCarIds.includes(baseCar.id))
    );
  }, [allAvailableUpgrades, baseCar]);

  // Categories list (includes YMM Direct-Fit when vehicle-matched or imported YMM parts exist)
  const categories: (UpgradeCategory | 'All' | 'YMM Direct-Fit')[] = [
    'All',
    'YMM Direct-Fit',
    'Performance Exhaust',
    'Custom Wheels',
    'Aero & Spoilers',
    'Turbo & Induction',
    'Suspension',
    'Braking',
    'ECU Tune'
  ];

  const filteredUpgrades = useMemo(() => {
    if (!baseCar) return [];
    return allAvailableUpgrades.filter(u => {
      const isCompatible = u.compatibleCarIds.includes('all') || u.compatibleCarIds.includes(baseCar.id);
      if (!isCompatible) return false;
      if (activeCategory === 'YMM Direct-Fit') return u.source === 'ymm';
      if (activeCategory !== 'All' && u.category !== activeCategory) return false;
      return true;
    });
  }, [activeCategory, baseCar, allAvailableUpgrades]);

  if (!baseCar) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-12 text-center border border-zinc-200 dark:border-zinc-800 shadow-2xs">
        <Wrench className="w-12 h-12 text-zinc-400 mx-auto mb-3 animate-pulse" />
        <h3 className="font-bold text-zinc-900 dark:text-white text-lg">Initializing Virtual Performance Garage...</h3>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">Select a base vehicle platform to begin customizing.</p>
      </div>
    );
  }

  const tunedTorqueFormatted = formatTorque(metricsDelta.tunedTorque, unitSystem);
  const baseTorqueFormatted = formatTorque(baseCar.torque, unitSystem);
  const torqueGainFormatted = formatTorque(metricsDelta.torqueGain, unitSystem);

  const tunedWeightFormatted = formatWeight(metricsDelta.tunedWeight, unitSystem);
  const baseWeightFormatted = formatWeight(baseCar.weight, unitSystem);
  const weightDeltaFormatted = formatWeight(Math.abs(metricsDelta.weightDelta), unitSystem);

  return (
    <div id="build-your-own-workspace" className="space-y-8 animate-in fade-in duration-300">
      {/* Top Banner: Base Car Selector & Tuner Workspace Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xs transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50">
                Virtual Performance Garage
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                Real-Time Dyno & Physics Recalculation
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white font-condensed tracking-tight uppercase">
              Build & Tune Your Machine
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400 text-xs sm:text-sm max-w-2xl">
              Select a factory base vehicle, browse verified performance exhausts, forged wheels, aero wings, and turbos, and watch the output, torque, curb weight, and project budget recalculate dynamically.
            </p>
          </div>

          {/* Base Vehicle Selector, Saved Garage & Reset Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id="toggle-saved-garage-btn"
              type="button"
              onClick={() => setShowGarageLibrary(prev => !prev)}
              className={`h-10 px-3.5 text-xs font-bold rounded-xl border transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                showGarageLibrary
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white'
                  : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700 hover:border-red-500'
              }`}
              title="Open your saved builds garage"
            >
              <FolderOpen className="w-3.5 h-3.5 text-red-500" />
              <span>Saved Garage ({savedBuilds.length})</span>
            </button>

            <button
              id="toggle-car-search-picker-btn"
              type="button"
              onClick={() => setIsCarPickerOpen(prev => !prev)}
              className={`h-10 px-3.5 text-xs font-bold rounded-xl border transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                isCarPickerOpen
                  ? 'bg-red-600 text-white border-red-600 shadow-xs'
                  : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700 hover:border-red-500'
              }`}
              title="Search and select base car platform"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{isCarPickerOpen ? 'Close Search' : 'Change Car'}</span>
            </button>

            <button
              id="reset-build-btn"
              type="button"
              onClick={handleClearBuild}
              className="h-10 px-3.5 text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 border border-zinc-200 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-800 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Reset back to factory baseline stock"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Stock</span>
            </button>
          </div>
        </div>

        {/* Saved Builds Library Drawer */}
        {showGarageLibrary && (
          <div
            id="saved-builds-garage-panel"
            className="mt-5 pt-5 border-t border-zinc-200 dark:border-zinc-800 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-wider font-condensed">
                  Saved Builds Garage
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Saved locally in your browser · Load any build to continue tuning or pit Stock vs. Tuned
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGarageLibrary(false)}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                Hide
              </button>
            </div>

            {savedBuilds.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/60 dark:bg-zinc-950/40 text-center">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  No custom builds saved yet
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Configure upgrades below and click “Save to Garage” to store your custom build here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {savedBuilds.map((build) => {
                  const stockCar = allCars.find(c => c.id === build.baseCarId);
                  const isCurrentlyEditing = editingBuildId === build.id;
                  return (
                    <div
                      key={build.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                        isCurrentlyEditing
                          ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={build.tunedCar.imageUrl}
                          alt={build.buildName}
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 rounded-lg object-cover bg-zinc-200 dark:bg-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                            {build.buildName}
                          </div>
                          <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            {build.baseCarName}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                            <span className="font-bold text-red-600 dark:text-red-400">
                              {formatPower(build.tunedCar.hp, unitSystem)}
                            </span>
                            <span>·</span>
                            <span>0–60 {build.tunedCar.acceleration060}s</span>
                            <span>·</span>
                            <span>{formatCurrency(build.totalCost)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
                        <button
                          type="button"
                          onClick={() => handleLoadSavedBuild(build)}
                          className="flex-1 h-8 px-2.5 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {isCurrentlyEditing ? 'Loaded' : 'Load'}
                        </button>
                        {stockCar && (
                          <button
                            type="button"
                            onClick={() => handleCompareStockVsTunedClick(stockCar, build.tunedCar)}
                            className="flex-1 h-8 px-2.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                            title="Open side-by-side comparison of Stock vs. Tuned build"
                          >
                            <GitCompare className="w-3.5 h-3.5" />
                            <span>Stock vs Tuned</span>
                          </button>
                        )}
                        {onDeleteSavedBuild && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSavedBuild(build.id);
                              if (editingBuildId === build.id) setEditingBuildId(null);
                            }}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
                            title="Delete saved build"
                            aria-label={`Delete ${build.buildName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Search Bar for Base Car Selection */}
        <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="build-car-search-input"
                type="text"
                value={carSearchTerm}
                onChange={(e) => {
                  setCarSearchTerm(e.target.value);
                  if (!isCarPickerOpen) setIsCarPickerOpen(true);
                }}
                onFocus={() => setIsCarPickerOpen(true)}
                placeholder="Search base cars by make, model, year, engine (e.g. Porsche, Supra, Corvette, V8, AWD)..."
                className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm font-medium bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all shadow-inner"
              />
              {carSearchTerm && (
                <button
                  onClick={() => setCarSearchTerm('')}
                  className="p-1 rounded-full text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  title="Clear car search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Dropdown select for instant choice */}
            <div className="flex items-center gap-2">
              <div className="relative min-w-[200px]">
                <select
                  id="base-car-dropdown"
                  value={selectedCarId}
                  onChange={(e) => setSelectedCarId(e.target.value)}
                  className="w-full text-xs font-bold text-zinc-900 dark:text-white bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-xl px-3 py-2 pr-8 appearance-none focus:ring-2 focus:ring-red-500 focus:outline-none cursor-pointer"
                >
                  {filteredBaseCars.map((car) => (
                    <option key={car.id} value={car.id} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">
                      {car.year} {car.make} {car.model} ({car.hp} HP)
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                {filteredBaseCars.length} of {allCars.length} match
              </span>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mr-1 hidden sm:inline flex items-center gap-1">
              <Filter className="w-3 h-3 text-red-500" />
              Category:
            </span>
            {baseCarCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCarCategoryFilter(cat);
                  setIsCarPickerOpen(true);
                }}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                  carCategoryFilter === cat
                    ? 'bg-red-600 text-white shadow-2xs'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border border-zinc-200/80 dark:border-zinc-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Expandable Visual Car Selection Grid Tray */}
          {isCarPickerOpen && (
            <div 
              id="base-car-visual-picker-tray"
              className="mt-3 p-3 bg-zinc-50 dark:bg-zinc-950/80 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-inner max-h-80 overflow-y-auto space-y-2 animate-in fade-in duration-200"
            >
              <div className="flex items-center justify-between text-xs text-zinc-500 px-1 pb-1 border-b border-zinc-200 dark:border-zinc-800">
                <span className="font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider text-[11px]">
                  Select Base Vehicle ({filteredBaseCars.length} Available):
                </span>
                <button
                  type="button"
                  onClick={() => setIsCarPickerOpen(false)}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer font-semibold"
                >
                  Close Tray
                </button>
              </div>

              {filteredBaseCars.length === 0 ? (
                <div className="p-8 text-center text-zinc-500">
                  <CarIcon className="w-8 h-8 mx-auto mb-2 text-zinc-400" />
                  <p className="text-xs font-semibold">No base vehicles matched "{carSearchTerm}".</p>
                  <button
                    onClick={() => {
                      setCarSearchTerm('');
                      setCarCategoryFilter('All');
                    }}
                    className="mt-2 text-xs font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    Clear Search Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {filteredBaseCars.map((car) => {
                    const isSelected = car.id === selectedCarId;
                    return (
                      <button
                        key={car.id}
                        type="button"
                        onClick={() => {
                          setSelectedCarId(car.id);
                          if (onSelectBaseCarId) onSelectBaseCarId(car.id);
                          setIsCarPickerOpen(false);
                        }}
                        className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer flex gap-2.5 items-center relative group ${
                          isSelected
                            ? 'bg-red-50 dark:bg-red-950/40 border-red-500 ring-2 ring-red-500/20 shadow-xs'
                            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-red-400 dark:hover:border-red-500 hover:shadow-xs'
                        }`}
                      >
                        <div className="relative w-16 h-12 rounded-lg bg-zinc-900 overflow-hidden shrink-0">
                          <img
                            src={car.imageUrl}
                            alt={car.model}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=400&q=80';
                            }}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-mono text-zinc-400 block truncate leading-tight">
                            {car.year} {car.make}
                          </span>
                          <span className="text-xs font-bold text-zinc-900 dark:text-white block truncate leading-tight">
                            {car.model}
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono text-zinc-500">
                            <span className="font-bold text-red-600 dark:text-red-400">{car.hp} HP</span>
                            <span>•</span>
                            <span>{car.drivetrain}</span>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Hero Visualizer: Base Car + Dyno Performance Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Vehicle Card & Visual Specs */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-2xs transition-colors">
          <div className="relative aspect-16/10 bg-zinc-950 overflow-hidden">
            <img
              src={baseCar.imageUrl}
              alt={`${baseCar.make} ${baseCar.model}`}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/20 to-transparent pointer-events-none" />
            
            <div className="absolute top-3 left-3 bg-red-600 text-white font-black text-xs px-2.5 py-1 rounded-md uppercase tracking-wider font-condensed">
              Base: {baseCar.make} {baseCar.model}
            </div>

            <div className="absolute top-3 right-3 bg-zinc-950/85 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-md font-mono border border-white/15 tabular-nums">
              Market Avg: {formatCurrency(baseCar.price)}
            </div>

            <div className="absolute bottom-3 left-3 right-3 text-white flex justify-between items-end">
              <div>
                <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block">
                  {baseCar.trim}
                </span>
                <span className="text-xs text-zinc-400 font-mono">
                  {baseCar.engine} • {baseCar.drivetrain}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-red-400 uppercase tracking-tight block">
                  {installedUpgrades.length} Upgrades Active
                </span>
              </div>
            </div>
          </div>

          {/* Quick Presets Bar */}
          <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800">
            <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span>Recommended Tuner Preset Packages:</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {BUILD_PRESET_PACKAGES.map((pkg, idx) => (
                <button
                  key={idx}
                  onClick={() => applyPresetPackage(pkg.upgradeIds)}
                  className="text-left p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-red-300 dark:hover:border-red-600 bg-white dark:bg-zinc-800 hover:bg-red-50/50 dark:hover:bg-red-950/20 transition-all text-xs group cursor-pointer"
                >
                  <div className="font-bold text-zinc-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 flex items-center justify-between">
                    <span>{pkg.title}</span>
                    <span className="text-[10px] text-zinc-400 font-normal">
                      {pkg.upgradeIds.length} Parts
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                    {pkg.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Recalculated Dyno Metrics & Cost Summary */}
        <div className="lg:col-span-7 space-y-6">
          {/* Real-time Metric Gauges Card */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xs transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-red-600 dark:text-red-400" />
                <h3 className="font-bold text-zinc-900 dark:text-white text-sm uppercase tracking-wider font-condensed">
                  Dynamic Dyno Telemetry & Physics Metrics
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 px-2.5 py-0.5 rounded-md border border-red-200 dark:border-red-900/40">
                {metricsDelta.hpGain > 0 ? `+${metricsDelta.hpGain} HP Tuned Gain` : 'Factory Baseline'}
              </span>
            </div>

            {/* 4-Box Telemetry Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {/* Horsepower */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight">Power / Output</span>
                <div className="my-1">
                  <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white font-condensed">
                    {formatPower(metricsDelta.tunedHp, unitSystem)}
                  </span>
                  <span className="text-xs text-zinc-400 block mt-0.5">Stock: {formatPower(baseCar.hp, unitSystem)}</span>
                </div>
                {metricsDelta.hpGain > 0 ? (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded self-start font-mono">
                    +{metricsDelta.hpGain} HP
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-400 font-mono">Stock</span>
                )}
              </div>

              {/* Torque */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight">Torque</span>
                <div className="my-1">
                  <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white font-condensed">
                    {tunedTorqueFormatted.value} {tunedTorqueFormatted.label}
                  </span>
                  <span className="text-xs text-zinc-400 block mt-0.5">Stock: {baseTorqueFormatted.value} {baseTorqueFormatted.label}</span>
                </div>
                {metricsDelta.torqueGain > 0 ? (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded self-start font-mono">
                    +{torqueGainFormatted.value} {torqueGainFormatted.label}
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-400 font-mono">Stock</span>
                )}
              </div>

              {/* Curb Weight */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight">Curb Weight</span>
                <div className="my-1">
                  <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white font-condensed">
                    {tunedWeightFormatted.value} {tunedWeightFormatted.label}
                  </span>
                  <span className="text-xs text-zinc-400 block mt-0.5">Stock: {baseWeightFormatted.value} {baseWeightFormatted.label}</span>
                </div>
                {metricsDelta.weightDelta < 0 ? (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded self-start font-mono">
                    -{weightDeltaFormatted.value} {weightDeltaFormatted.label} reduction!
                  </span>
                ) : metricsDelta.weightDelta > 0 ? (
                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 bg-amber-100/70 dark:bg-amber-950/60 px-1.5 py-0.5 rounded self-start font-mono">
                    +{weightDeltaFormatted.value} {weightDeltaFormatted.label} (Aero/Cooling)
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-400 font-mono">Stock</span>
                )}
              </div>

              {/* 0-60 MPH Acceleration */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight">
                  {unitSystem === 'metric' ? '0-100 km/h' : '0-60 MPH Launch'}
                </span>
                <div className="my-1">
                  <span className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white font-condensed">
                    {metricsDelta.tuned060}s
                  </span>
                  <span className="text-xs text-zinc-400 block mt-0.5">Stock: {baseCar.acceleration060}s</span>
                </div>
                {metricsDelta.tuned060 < baseCar.acceleration060 ? (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded self-start font-mono">
                    -{(baseCar.acceleration060 - metricsDelta.tuned060).toFixed(2)}s faster
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-400 font-mono">Stock</span>
                )}
              </div>
            </div>

            {/* Extended Benchmark Dials: Power-to-Weight Ratio & Downforce */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs">
              <div className="p-3 rounded-lg bg-red-50/50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 flex items-center justify-between">
                <div>
                  <span className="font-bold text-zinc-900 dark:text-white block">
                    Power-to-Weight Ratio
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                    Stock: {metricsDelta.basePowerToWeight.hpPerTon} {metricsDelta.basePowerToWeight.unitLabel}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-black text-red-600 dark:text-red-400 font-mono">
                    {metricsDelta.tunedPowerToWeight.hpPerTon}
                  </span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block uppercase">{metricsDelta.tunedPowerToWeight.unitLabel}</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
                <div>
                  <span className="font-bold text-zinc-900 dark:text-white block">
                    Aerodynamic Downforce
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                    At {unitSystem === 'metric' ? '193 km/h' : '120 mph'} cornering speed
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-black text-zinc-900 dark:text-white font-mono">
                    {metricsDelta.downforceLbs > 0 
                      ? (unitSystem === 'metric' ? `+${Math.round(metricsDelta.downforceLbs * 0.453592)} kg` : `+${metricsDelta.downforceLbs} lbs`)
                      : 'Factory Aero'}
                  </span>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block uppercase">Rear Load</span>
                </div>
              </div>
            </div>
          </div>

          {/* Project Cost & Financial Estimator Card */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xs transition-colors">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-red-600 dark:text-red-400" />
                <h3 className="font-bold text-zinc-900 dark:text-white text-sm uppercase tracking-wider font-condensed">
                  Build Budget & Financial Breakdown
                </h3>
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeLabor}
                  onChange={(e) => setIncludeLabor(e.target.checked)}
                  className="rounded text-red-600 focus:ring-red-500 border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 cursor-pointer"
                />
                <span className="font-medium">Include Shop Installation Labor</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-4 text-xs">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium block">Base Vehicle Market Price</span>
                <span className="text-base font-bold text-zinc-900 dark:text-white font-mono mt-0.5 block">
                  {formatCurrency(baseCar.price)}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium block">
                  Aftermarket Parts ({installedUpgrades.length})
                </span>
                <span className="text-base font-bold text-red-600 dark:text-red-400 font-mono mt-0.5 block">
                  +{formatCurrency(metricsDelta.partsCost)}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium block">Shop Labor (Est.)</span>
                <span className="text-base font-bold text-zinc-700 dark:text-zinc-300 font-mono mt-0.5 block">
                  {includeLabor ? `+${formatCurrency(metricsDelta.laborCost)}` : '$0 (DIY)'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-red-600 text-white shadow-xs">
                <span className="text-red-100 font-medium text-[11px] block uppercase tracking-wider">
                  Total Project Cost
                </span>
                <span className="text-lg font-black text-white font-mono mt-0.5 block">
                  {formatCurrency(metricsDelta.totalCost)}
                </span>
              </div>
            </div>

            {/* Save to Garage & Push to Comparison CTAs */}
            <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <input
                  id="build-name-input"
                  type="text"
                  value={buildName}
                  onChange={(e) => setBuildName(e.target.value)}
                  placeholder="Custom Build Name (e.g. Apex Stage 2)"
                  className="w-full lg:max-w-xs px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg text-xs font-bold text-zinc-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onSaveBuild && (
                  <button
                    id="save-build-to-garage-btn"
                    type="button"
                    onClick={handleSaveToGarage}
                    className="h-10 px-4 bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>
                      {savedNotification
                        ? 'Saved to Garage'
                        : editingBuildId
                        ? 'Update Saved Build'
                        : 'Save to Garage'}
                    </span>
                  </button>
                )}

                {currentTunedCar && (
                  <button
                    id="compare-stock-vs-tuned-btn"
                    type="button"
                    onClick={() => handleCompareStockVsTunedClick(baseCar, currentTunedCar)}
                    className="h-10 px-4 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Open Car Comparison with Stock Base Car vs. Your Tuned Build side-by-side"
                  >
                    <GitCompare className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                    <span>Stock vs. Tuned</span>
                  </button>
                )}

                {onShareBuildLink && (
                  <button
                    id="share-build-link-btn"
                    type="button"
                    onClick={() => {
                      onShareBuildLink();
                      setLinkCopiedToast(true);
                      setTimeout(() => setLinkCopiedToast(false), 2500);
                    }}
                    className="h-10 px-3.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Copy a direct link that loads this exact base car and installed mods"
                  >
                    <Share2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                    <span>{linkCopiedToast ? 'Build Link Copied' : 'Share Build Link'}</span>
                  </button>
                )}

                <button
                  id="send-build-to-comparison-btn"
                  type="button"
                  onClick={handleExportToComparison}
                  className="h-10 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs inline-flex items-center justify-center gap-1.5 group cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-200" />
                  <span>{copiedNotification ? 'Added to Comparison' : 'Add to Comparison'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Stock vs. Tuned Delta & Dyno Curve Section */}
      {currentTunedCar && (
        <section
          id="stock-vs-tuned-panel"
          aria-label="Stock versus Tuned Comparison"
          className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xs transition-colors space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-white uppercase tracking-wider font-condensed">
                Stock vs. Tuned Breakdown
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Factory {baseCar.year} {baseCar.make} {baseCar.model} compared directly against {buildName.trim() || 'your custom build'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCompareStockVsTunedClick(baseCar, currentTunedCar)}
              className="h-9 px-3.5 rounded-lg text-xs font-bold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-900/40 inline-flex items-center gap-1.5 self-start sm:self-auto transition-colors whitespace-nowrap cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>Open Full Stock vs. Tuned Matrix</span>
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Compact Stock vs Tuned Spec Delta Table */}
            <div className="xl:col-span-5 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase font-condensed tracking-wider">
                    <th className="py-2 pr-3 font-bold">Metric</th>
                    <th className="py-2 px-3 font-bold">Stock</th>
                    <th className="py-2 px-3 font-bold text-red-600 dark:text-red-400">Tuned</th>
                    <th className="py-2 pl-3 font-bold text-right">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 font-mono tabular-nums">
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Power</td>
                    <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{formatPower(baseCar.hp, unitSystem)}</td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{formatPower(metricsDelta.tunedHp, unitSystem)}</td>
                    <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.hpGain > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'}`}>
                      {metricsDelta.hpGain > 0 ? `+${metricsDelta.hpGain} HP` : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Torque</td>
                    <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{baseTorqueFormatted.value} {baseTorqueFormatted.label}</td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{tunedTorqueFormatted.value} {tunedTorqueFormatted.label}</td>
                    <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.torqueGain > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'}`}>
                      {metricsDelta.torqueGain > 0 ? `+${torqueGainFormatted.value}` : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Curb Weight</td>
                    <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{baseWeightFormatted.value} {baseWeightFormatted.label}</td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{tunedWeightFormatted.value} {tunedWeightFormatted.label}</td>
                    <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.weightDelta < 0 ? 'text-emerald-600 dark:text-emerald-400' : metricsDelta.weightDelta > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'}`}>
                      {metricsDelta.weightDelta !== 0
                        ? `${metricsDelta.weightDelta < 0 ? '-' : '+'}${weightDeltaFormatted.value}`
                        : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">0–60 mph</td>
                    <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{baseCar.acceleration060}s</td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{metricsDelta.tuned060}s</td>
                    <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.tuned060 < baseCar.acceleration060 ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'}`}>
                      {metricsDelta.tuned060 < baseCar.acceleration060
                        ? `-${(baseCar.acceleration060 - metricsDelta.tuned060).toFixed(2)}s`
                        : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">1/4 Mile</td>
                    <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{baseCar.quarterMile}s</td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{metricsDelta.tunedQuarterMile}s</td>
                    <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.tunedQuarterMile < baseCar.quarterMile ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'}`}>
                      {metricsDelta.tunedQuarterMile < baseCar.quarterMile
                        ? `-${(baseCar.quarterMile - metricsDelta.tunedQuarterMile).toFixed(2)}s`
                        : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Top Speed</td>
                    <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">
                      {formatSpeed(baseCar.maxSpeed, unitSystem).value} {formatSpeed(baseCar.maxSpeed, unitSystem).label}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">
                      {formatSpeed(metricsDelta.tunedMaxSpeed, unitSystem).value} {formatSpeed(metricsDelta.tunedMaxSpeed, unitSystem).label}
                    </td>
                    <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.tunedMaxSpeed > baseCar.maxSpeed ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'}`}>
                      {metricsDelta.tunedMaxSpeed > baseCar.maxSpeed
                        ? `+${formatSpeed(metricsDelta.tunedMaxSpeed, unitSystem).value - formatSpeed(baseCar.maxSpeed, unitSystem).value}`
                        : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Downforce</td>
                    <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">
                      {formatDownforce(baseCar.downforce, unitSystem).value} {formatDownforce(baseCar.downforce, unitSystem).label}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">
                      {formatDownforce(metricsDelta.tunedDownforce, unitSystem).value} {formatDownforce(metricsDelta.tunedDownforce, unitSystem).label}
                    </td>
                    <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.downforceLbs > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'}`}>
                      {metricsDelta.downforceLbs > 0
                        ? `+${unitSystem === 'metric' ? Math.round(metricsDelta.downforceLbs * 0.453592) : metricsDelta.downforceLbs}`
                        : '—'}
                    </td>
                  </tr>
                  {baseCar.lapTimeSeconds > 0 && (
                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Est. Lap Time</td>
                      <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{baseCar.lapTime}</td>
                      <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{metricsDelta.tunedLapTime}</td>
                      <td className={`py-2.5 pl-3 text-right font-bold ${metricsDelta.tunedLapSeconds < baseCar.lapTimeSeconds ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'}`}>
                        {metricsDelta.tunedLapSeconds < baseCar.lapTimeSeconds
                          ? `-${(baseCar.lapTimeSeconds - metricsDelta.tunedLapSeconds).toFixed(2)}s`
                          : '—'}
                      </td>
                    </tr>
                  )}
                  {(() => {
                    const baseOwn = calculateOwnershipCosts(baseCar);
                    const tunedOwn = calculateOwnershipCosts(currentTunedCar);
                    const costHpDelta = tunedOwn.costPerHp - baseOwn.costPerHp;
                    const maintDelta = tunedOwn.yearlyMaintenanceTotal - baseOwn.yearlyMaintenanceTotal;
                    return (
                      <>
                        <tr>
                          <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Cost / HP</td>
                          <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{formatCurrency(baseOwn.costPerHp)}</td>
                          <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{formatCurrency(tunedOwn.costPerHp)}</td>
                          <td className={`py-2.5 pl-3 text-right font-bold ${costHpDelta < 0 ? 'text-emerald-600 dark:text-emerald-400' : costHpDelta > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'}`}>
                            {costHpDelta !== 0 ? `${costHpDelta > 0 ? '+' : '-'}${formatCurrency(Math.abs(costHpDelta))}` : '—'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-3 font-sans font-semibold text-zinc-700 dark:text-zinc-300">Yearly Maint.</td>
                          <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{formatCurrency(baseOwn.yearlyMaintenanceTotal)}/yr</td>
                          <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">{formatCurrency(tunedOwn.yearlyMaintenanceTotal)}/yr</td>
                          <td className={`py-2.5 pl-3 text-right font-bold ${maintDelta > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'}`}>
                            {maintDelta > 0 ? `+${formatCurrency(maintDelta)}` : '—'}
                          </td>
                        </tr>
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>

            {/* Live Stock vs Tuned Dyno Curve */}
            <div className="xl:col-span-7 xl:border-l xl:border-zinc-100 xl:dark:border-zinc-800 xl:pl-6">
              <DynoCurveChart
                cars={[baseCar, currentTunedCar]}
                unitSystem={unitSystem}
                compact
                title="Stock vs. Tuned Dyno Curve"
                subtitle="Real-time simulated HP & torque curve gain from your installed upgrades"
              />
            </div>
          </div>
        </section>
      )}

      {/* Live Engine & Exhaust Audio Rev Preview for Tuned Build */}
      {currentTunedCar && (
        <EngineAudioRevPanel
          cars={[currentTunedCar]}
          defaultExhaustMode={
            installedUpgrades.some((u) => u.category === 'Performance Exhaust') ? 'titanium' : 'valved'
          }
          compact
        />
      )}

      {/* Interactive Aftermarket Catalog Browser */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-2xs transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-red-600 dark:text-red-400" />
              <h3 className="font-bold text-zinc-900 dark:text-white text-base uppercase tracking-wider font-condensed">
                Browse & Add Compatible Aftermarket Upgrades
              </h3>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Click any component to install or remove it from your project. Changes update the dyno telemetry above instantly.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div 
            onWheel={handleHorizontalWheel}
            className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar touch-pan-x pb-1 scroll-smooth max-w-full"
          >
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                  activeCategory === cat
                    ? cat === 'YMM Direct-Fit'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-red-600 text-white shadow-xs'
                    : cat === 'YMM Direct-Fit'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                    : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                {cat === 'YMM Direct-Fit'
                  ? `YMM Direct-Fit (${ymmUpgradesForActiveCar.length})`
                  : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Empty state for YMM Direct-Fit if chassis has no YMM entries yet */}
        {filteredUpgrades.length === 0 && (
          <div className="mt-6 p-8 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-950/40">
            <Wrench className="w-7 h-7 text-zinc-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              No direct-fit YMM catalog parts matched {baseCar.year} {baseCar.make} {baseCar.model} yet
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Browse the YMM Parts Finder tab to send any vehicle-specific part straight into this garage, or switch to All upgrades.
            </p>
          </div>
        )}

        {/* Upgrade Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {filteredUpgrades.map((upgrade) => {
            const isInstalled = installedUpgradeIds.includes(upgrade.id);
            const partTorque = formatTorque(upgrade.torqueDelta, unitSystem);
            const partWeight = formatWeight(Math.abs(upgrade.weightDelta), unitSystem);

            return (
              <div
                key={upgrade.id}
                id={`upgrade-card-${upgrade.id}`}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between ${
                  isInstalled
                    ? 'border-red-600 bg-red-50/20 dark:bg-red-950/20 shadow-xs ring-2 ring-red-600/30'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-xs'
                }`}
              >
                {/* Image & Badge Strip */}
                <div className="relative aspect-[4/3] bg-zinc-950 overflow-hidden">
                  <img
                    src={upgrade.imageUrl || getAccuratePartImage(upgrade.category, upgrade.name)}
                    alt={upgrade.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = getAccuratePartImage(upgrade.category, upgrade.name);
                      if (e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span className="bg-zinc-900/90 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                      {upgrade.category}
                    </span>
                    {upgrade.source === 'ymm' && (
                      <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                        YMM Direct-Fit
                      </span>
                    )}
                  </div>
                  <div className="absolute top-2 right-2 bg-red-600 text-white font-mono text-xs font-bold px-2.5 py-0.5 rounded shadow-xs">
                    {formatCurrency(upgrade.price)}
                  </div>
                </div>

                {/* Content Details */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight truncate">
                        {upgrade.brand}
                      </span>
                      {upgrade.sku && (
                        <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                          SKU: {upgrade.sku}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-white leading-snug line-clamp-2 mt-0.5">
                      {upgrade.name}
                    </h4>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2">
                      {upgrade.description}
                    </p>
                  </div>

                  {/* Impact Metric Chips */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {upgrade.hpDelta > 0 && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold font-mono border border-emerald-200 dark:border-emerald-800">
                        +{upgrade.hpDelta} HP
                      </span>
                    )}
                    {upgrade.torqueDelta > 0 && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 text-[11px] font-bold font-mono border border-blue-200 dark:border-blue-800">
                        +{partTorque.value} {partTorque.label}
                      </span>
                    )}
                    {upgrade.weightDelta !== 0 && (
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono border ${
                        upgrade.weightDelta < 0 
                          ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800' 
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                      }`}>
                        {upgrade.weightDelta < 0 ? `-${partWeight.value} ${partWeight.label}` : `+${partWeight.value} ${partWeight.label}`}
                      </span>
                    )}
                    {upgrade.downforceDeltaLbs && (
                      <span className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 text-[11px] font-bold font-mono border border-red-200 dark:border-red-800">
                        {unitSystem === 'metric' 
                          ? `+${Math.round(upgrade.downforceDeltaLbs * 0.453592)} kg aero`
                          : `+${upgrade.downforceDeltaLbs} lbs downforce`}
                      </span>
                    )}
                  </div>

                  {/* Quality & Install Button */}
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-zinc-800 dark:text-zinc-200">{upgrade.qualityRating}</span>
                      <span className="text-[11px]">({upgrade.reviewCount})</span>
                    </div>

                    <button
                      onClick={() => toggleUpgrade(upgrade.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        isInstalled
                          ? 'bg-red-600 hover:bg-red-700 text-white shadow-xs'
                          : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {isInstalled ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Installed</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Build</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

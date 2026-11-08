import React from 'react';
import { UnitSystem } from '../types';
import { Gauge, Wrench, Plus, RefreshCw, Car as CarIcon, Sparkles, Database, Moon, Sun, Code2 } from 'lucide-react';

export type NavTab = 'cars' | 'parts' | 'ymm' | 'build' | 'html';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  unitSystem: UnitSystem;
  onToggleUnit: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenAddModal: () => void;
  onResetToPresets: () => void;
  onOpenImageSettings: () => void;
  onOpenAiCarModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  unitSystem,
  onToggleUnit,
  isDarkMode,
  onToggleTheme,
  onOpenAddModal,
  onResetToPresets,
  onOpenImageSettings,
  onOpenAiCarModal
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 shadow-xs transition-colors">
      {/* Racing Red Top Accent Line */}
      <div className="h-1 bg-linear-to-r from-red-600 via-red-500 to-red-700 w-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div 
              id="app-brand-logo-box" 
              className="w-10 h-10 rounded-xl bg-linear-to-br from-red-600 to-red-700 text-white flex items-center justify-center shadow-md shadow-red-600/30 ring-1 ring-red-400/40 relative overflow-hidden group cursor-pointer hover:scale-105 transition-all"
              title="ApexCompare GT Studio"
            >
              <div className="absolute inset-0 bg-radial-[at_top_left] from-white/30 via-transparent to-black/20 pointer-events-none" />
              <div className="relative flex items-center justify-center">
                <Gauge className="w-5 h-5 text-white drop-shadow-xs transition-transform group-hover:rotate-12 duration-300" />
                <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-amber-400 rounded-full border border-red-800 shadow-xs" title="Peak RPM" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-xl tracking-tight text-zinc-900 dark:text-white font-condensed uppercase">
                  Apex<span className="text-red-600">Compare</span>
                </span>
                <span className="bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400 text-[10px] font-bold px-1.5 py-0.5 rounded border border-red-200 dark:border-red-900/50 uppercase tracking-widest">
                  GT Studio
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 hidden sm:block">
                Benchmarking Cars & Aftermarket Performance Parts
              </p>
            </div>
          </div>

          {/* Center Tabs: Cars vs Parts vs YMM Finder vs Build Your Own */}
          <div 
            onWheel={(e) => {
              if (e.deltaY !== 0) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="flex items-center p-1 bg-zinc-100 dark:bg-zinc-800/90 rounded-xl border border-zinc-200 dark:border-zinc-700/80 overflow-x-auto custom-scrollbar touch-pan-x flex-nowrap max-w-[50vw] sm:max-w-none scroll-smooth"
          >
            <button
              id="tab-cars-btn"
              onClick={() => onTabChange('cars')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'cars'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60'
              }`}
            >
              <CarIcon className="w-4 h-4" />
              <span>Cars</span>
            </button>

            <button
              id="tab-parts-btn"
              onClick={() => onTabChange('parts')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'parts'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>Parts</span>
            </button>

            <button
              id="tab-ymm-btn"
              onClick={() => onTabChange('ymm')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'ymm'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>YMM Finder</span>
            </button>

            <button
              id="tab-build-btn"
              onClick={() => onTabChange('build')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'build'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Build Your Own</span>
            </button>

            <button
              id="tab-html-btn"
              onClick={() => onTabChange('html')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'html'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60'
              }`}
            >
              <Code2 className="w-4 h-4 text-emerald-400" />
              <span>HTML & JS Studio</span>
            </button>
          </div>

          {/* Right Utilities */}
          <div className="flex items-center gap-2">
            {/* Dark Mode Toggle */}
            <button
              id="toggle-dark-mode-btn"
              onClick={onToggleTheme}
              title={`Switch to ${isDarkMode ? 'Light Mode' : 'Dark Mode'}`}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 shadow-2xs transition-all cursor-pointer"
            >
              {isDarkMode ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-zinc-600" />
              )}
              <span className="hidden md:inline uppercase text-[10px]">{isDarkMode ? 'LIGHT' : 'DARK'}</span>
            </button>

            {/* CarImagery API Settings trigger */}
            <button
              id="open-image-settings-btn"
              onClick={onOpenImageSettings}
              title="CarImagery API Live Gateway & Vehicle Photography"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-400 transition-all shadow-2xs cursor-pointer"
            >
              <CarIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span className="flex items-center gap-1">
                <span>CarImagery API</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" title="API Online" />
              </span>
            </button>

            {/* Unit System Toggle (Metric vs Imperial) */}
            <button
              id="toggle-unit-system-btn"
              onClick={onToggleUnit}
              title={`Switch to ${unitSystem === 'imperial' ? 'Metric (km/h, kg, Nm)' : 'Imperial (mph, lbs, lb-ft)'}`}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 shadow-2xs transition-all cursor-pointer"
            >
              <Gauge className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span className="uppercase text-[11px] font-mono">{unitSystem === 'imperial' ? 'IMP' : 'METRIC'}</span>
            </button>

            {/* Custom Item Add */}
            {(activeTab === 'cars' || activeTab === 'parts') && (
              <button
                id="navbar-add-btn"
                onClick={onOpenAddModal}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white hover:bg-zinc-800 dark:hover:bg-zinc-700 shadow-2xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{activeTab === 'cars' ? 'Add Car' : 'Add Part'}</span>
              </button>
            )}

            {/* AI Instant Car Add */}
            {activeTab === 'cars' && onOpenAiCarModal && (
              <button
                id="navbar-ai-add-car-btn"
                onClick={onOpenAiCarModal}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-linear-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white shadow-2xs shadow-red-600/20 transition-all cursor-pointer border border-amber-400/30"
                title="Type any car name and AI will generate and add it"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300 animate-pulse" />
                <span>AI Add Car</span>
              </button>
            )}

            {/* Reset / Reload presets */}
            <button
              id="reset-presets-btn"
              onClick={onResetToPresets}
              title="Reset comparison slots"
              className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-zinc-800 rounded-lg transition-colors border border-transparent hover:border-red-100 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

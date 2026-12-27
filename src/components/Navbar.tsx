import React from 'react';
import { User } from 'firebase/auth';
import { UnitSystem } from '../types';
import { Gauge, Plus, Sparkles, Moon, Sun, UserCircle2 } from 'lucide-react';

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
  user?: User | null;
  onOpenAccountModal?: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'cars', label: 'Cars' },
  { id: 'parts', label: 'Parts' },
  { id: 'ymm', label: 'YMM Finder' },
  { id: 'build', label: 'Build' },
  { id: 'html', label: 'HTML Studio' }
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  unitSystem,
  onToggleUnit,
  isDarkMode,
  onToggleTheme,
  onOpenAddModal,
  onOpenAiCarModal,
  user,
  onOpenAccountModal
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/92 dark:bg-zinc-950/92 backdrop-blur-xl border-b border-zinc-200/90 dark:border-zinc-800/90 shadow-2xs transition-colors">
      {/* Motorsport Crimson-to-Amber Top Racing Stripe */}
      <div className="h-[3px] bg-linear-to-r from-red-700 via-red-500 to-amber-500 w-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 lg:gap-8 h-16">
          {/* Zone 1: Clean single-line brand wordmark */}
          <button
            type="button"
            id="app-brand-logo-box"
            onClick={() => onTabChange('cars')}
            className="flex items-center gap-2.5 shrink-0 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-lg"
            title="ApexCompare GT Studio"
          >
            <span className="w-8 h-8 rounded-lg bg-linear-to-br from-red-600 to-rose-700 text-white flex items-center justify-center shadow-sm shadow-red-600/30 group-hover:scale-105 group-hover:shadow-md group-hover:shadow-red-600/40 transition-all">
              <Gauge className="w-4 h-4" />
            </span>
            <span className="font-black italic text-xl tracking-tight text-zinc-900 dark:text-white font-condensed uppercase whitespace-nowrap">
              Apex<span className="bg-linear-to-r from-red-600 to-amber-500 dark:from-red-500 dark:to-amber-400 bg-clip-text text-transparent">Compare</span>
            </span>
          </button>

          {/* Zone 2: Clean typographic navigation links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-8 h-full"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`tab-${item.id}-btn`}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative h-full inline-flex items-center text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-linear-to-r from-red-600 to-amber-500 rounded-full shadow-[0_0_8px_rgba(220,38,38,0.55)]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact global preferences + 1 primary action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              id="toggle-unit-system-btn"
              type="button"
              onClick={onToggleUnit}
              title={`Switch to ${unitSystem === 'imperial' ? 'Metric (km/h, kg, Nm)' : 'Imperial (mph, lbs, lb-ft)'}`}
              className="h-9 px-2.5 inline-flex items-center justify-center text-xs font-bold font-mono tabular-nums rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-red-400/70 dark:hover:border-red-500/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {unitSystem === 'imperial' ? 'IMP' : 'METRIC'}
            </button>

            <button
              id="toggle-dark-mode-btn"
              type="button"
              onClick={onToggleTheme}
              title={`Switch to ${isDarkMode ? 'Light Mode' : 'Dark Mode'}`}
              aria-label={`Switch to ${isDarkMode ? 'Light Mode' : 'Dark Mode'}`}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-red-400/70 dark:hover:border-red-500/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors shrink-0 cursor-pointer"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-600" />
              )}
            </button>

            {activeTab === 'parts' ? (
              <button
                id="navbar-add-btn"
                type="button"
                onClick={onOpenAddModal}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-lg bg-linear-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-sm shadow-red-600/25 hover:shadow-md hover:shadow-red-600/35 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Part</span>
              </button>
            ) : onOpenAiCarModal ? (
              <button
                id="navbar-ai-add-car-btn"
                type="button"
                onClick={onOpenAiCarModal}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-lg bg-linear-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-sm shadow-red-600/25 hover:shadow-md hover:shadow-red-600/35 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                title="Type any car name and AI will generate and add it"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                <span>AI Add Car</span>
              </button>
            ) : null}

            {onOpenAccountModal && (
              <button
                id="navbar-account-btn"
                type="button"
                onClick={onOpenAccountModal}
                className={`h-9 px-2.5 inline-flex items-center gap-2 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  user
                    ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-red-400 dark:hover:border-red-500/60 text-zinc-800 dark:text-zinc-100'
                    : 'border-zinc-900 dark:border-zinc-200 bg-zinc-900 dark:bg-zinc-100 hover:bg-red-600 hover:border-red-600 dark:hover:bg-red-500 dark:hover:border-red-500 dark:hover:text-white text-white dark:text-zinc-900'
                }`}
                title={user ? `Cloud Garage: ${user.displayName || user.email}` : 'Sign in with Google to save cars, garages & setups'}
              >
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account'}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <UserCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {user ? (user.displayName?.split(' ')[0] || 'Garage') : 'Sign In'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile navigation row (< md only) */}
        <nav
          aria-label="Mobile navigation"
          className="flex md:hidden items-center gap-5 overflow-x-auto custom-scrollbar border-t border-zinc-100 dark:border-zinc-800/80 py-2.5 -mx-4 px-4"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`text-xs font-semibold whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-red-600 dark:text-red-400 border-b-2 border-red-600 dark:border-red-500'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

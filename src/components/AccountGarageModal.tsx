import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Car, CarPart, SavedBuild, SavedMatchup, UnitSystem } from '../types';
import { formatCurrency, formatPower } from '../utils/calculations';
import {
  X,
  LogIn,
  LogOut,
  Car as CarIcon,
  Wrench,
  Bookmark,
  Layers,
  Cloud,
  Trash2,
  ArrowUpRight,
  GitCompare,
  Plus,
  RefreshCw,
  Check
} from 'lucide-react';

interface AccountGarageModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  authError: string | null;
  isSigningIn: boolean;
  isSyncing: boolean;
  onSignInWithGoogle: () => void;
  onSignOut: () => void;
  onSyncLocalToCloud: () => void;
  unitSystem: UnitSystem;
  userCustomCars: Car[];
  savedBuilds: SavedBuild[];
  savedMatchups: SavedMatchup[];
  userCustomParts: CarPart[];
  activeCarsCount: number;
  onLoadCarToComparison: (car: Car) => void;
  onDeleteUserCar: (carId: string) => void;
  onOpenBuildInGarage: (build: SavedBuild) => void;
  onCompareBuildStockVsTuned: (build: SavedBuild) => void;
  onDeleteSavedBuild: (buildId: string) => void;
  onLoadSetup: (carIds: string[]) => void;
  onSaveCurrentSetup: (title: string) => void;
  onDeleteSetup: (setupId: string) => void;
}

export const AccountGarageModal: React.FC<AccountGarageModalProps> = ({
  isOpen,
  onClose,
  user,
  authReady,
  authError,
  isSigningIn,
  isSyncing,
  onSignInWithGoogle,
  onSignOut,
  onSyncLocalToCloud,
  unitSystem,
  userCustomCars,
  savedBuilds,
  savedMatchups,
  userCustomParts,
  activeCarsCount,
  onLoadCarToComparison,
  onDeleteUserCar,
  onOpenBuildInGarage,
  onCompareBuildStockVsTuned,
  onDeleteSavedBuild,
  onLoadSetup,
  onSaveCurrentSetup,
  onDeleteSetup
}) => {
  const [sectionTab, setSectionTab] = useState<'cars' | 'builds' | 'setups'>('builds');
  const [setupTitleInput, setSetupTitleInput] = useState('');
  const [justSavedSetup, setJustSavedSetup] = useState(false);

  if (!isOpen) return null;

  const handleSaveSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeCarsCount < 1) return;
    onSaveCurrentSetup(setupTitleInput.trim());
    setSetupTitleInput('');
    setJustSavedSetup(true);
    setTimeout(() => setJustSavedSetup(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Account and Cloud Garage"
    >
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="h-[2.5px] bg-linear-to-r from-red-600 via-amber-500 to-transparent shrink-0" />

        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 bg-zinc-50/80 dark:bg-zinc-950/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-red-600/10 dark:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black italic uppercase font-condensed text-zinc-900 dark:text-white tracking-wide truncate">
                {user ? 'My Account & Cloud Garage' : 'Sign In to Cloud Garage'}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {user
                  ? 'Your added cars, saved garage builds, and car setups sync automatically across devices.'
                  : 'Sign in with Google to save your custom cars, tuned builds, and comparison setups in the cloud.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close account modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {!user ? (
            /* Signed-out Sign-In Experience */
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1">
                  <div className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <CarIcon className="w-4 h-4 text-red-600 dark:text-red-400" />
                    Added Custom &amp; AI Cars
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Keep every AI-generated, custom-spec, and YMM vehicle you add tied to your account.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1">
                  <div className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-amber-500" />
                    Saved Performance Garages
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Access your custom tuned builds, mod lists, and stock-vs-tuned dyno setups anywhere.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1">
                  <div className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <Bookmark className="w-4 h-4 text-sky-500" />
                    Saved Car Setups &amp; Matchups
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Bookmark favorite multi-car showdowns and remember your active comparison slots.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-1">
                  <div className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-500" />
                    Custom Parts &amp; Preferences
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Sync custom aftermarket parts and your preferred Metric/Imperial units seamlessly.
                  </p>
                </div>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 font-medium">
                  {authError}
                </div>
              )}

              <div className="flex flex-col items-center gap-3 pt-2">
                <button
                  id="modal-google-signin-btn"
                  type="button"
                  disabled={!authReady || isSigningIn}
                  onClick={onSignInWithGoogle}
                  className="w-full sm:w-auto min-w-[260px] h-11 px-6 rounded-xl bg-linear-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-red-600/25 inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSigningIn ? 'Signing in...' : 'Continue with Google'}</span>
                </button>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 text-center">
                  Existing local cars, builds, and setups on this device can be synced right into your account.
                </span>
              </div>
            </div>
          ) : (
            /* Signed-in Cloud Garage Dashboard */
            <>
              {/* Profile Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Account avatar'}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full border-2 border-red-500/60 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-red-600 text-white font-black text-base flex items-center justify-center shrink-0">
                      {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                      {user.displayName || 'Apex Driver'}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {user.email}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={onSyncLocalToCloud}
                    className="h-9 px-3 rounded-lg text-xs font-bold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-red-400 text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    title="Upload any local cars, builds, or setups to your cloud account"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-red-500 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                  </button>

                  <button
                    id="modal-signout-btn"
                    type="button"
                    onClick={onSignOut}
                    className="h-9 px-3 rounded-lg text-xs font-bold border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              {/* 4-Metric Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-zinc-500">
                    Added Cars
                  </div>
                  <div className="text-xl font-black text-zinc-900 dark:text-white mt-0.5">
                    {userCustomCars.length}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-zinc-500">
                    Saved Builds
                  </div>
                  <div className="text-xl font-black text-red-600 dark:text-red-400 mt-0.5">
                    {savedBuilds.length}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-zinc-500">
                    Car Setups
                  </div>
                  <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5">
                    {savedMatchups.length}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-zinc-500">
                    Custom Parts
                  </div>
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {userCustomParts.length}
                  </div>
                </div>
              </div>

              {/* Save Current Comparison Setup Quick Bar */}
              <form
                onSubmit={handleSaveSetupSubmit}
                className="flex flex-col sm:flex-row gap-2 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40"
              >
                <input
                  type="text"
                  value={setupTitleInput}
                  onChange={(e) => setSetupTitleInput(e.target.value)}
                  maxLength={120}
                  placeholder="Name your current car comparison setup (e.g. Track Day Trio)..."
                  className="flex-1 h-9 px-3 rounded-lg text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <button
                  type="submit"
                  disabled={activeCarsCount < 1}
                  className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {justSavedSetup ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{justSavedSetup ? 'Setup Saved' : 'Save Current Setup'}</span>
                </button>
              </form>

              {/* Section Tabs */}
              <div className="flex p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSectionTab('builds')}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                    sectionTab === 'builds'
                      ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  Saved Garage Builds ({savedBuilds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSectionTab('setups')}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                    sectionTab === 'setups'
                      ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  Car Setups ({savedMatchups.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSectionTab('cars')}
                  className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                    sectionTab === 'cars'
                      ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  Added Cars ({userCustomCars.length})
                </button>
              </div>

              {/* Section Content */}
              {sectionTab === 'builds' && (
                <div className="space-y-2.5">
                  {savedBuilds.length === 0 ? (
                    <div className="p-6 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-xs text-zinc-500 dark:text-zinc-400">
                      No saved garage builds yet. Configure a build in the Build tab and click “Save to Garage” to store it in your account.
                    </div>
                  ) : (
                    savedBuilds.map((build) => (
                      <div
                        key={build.id}
                        className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={build.tunedCar.imageUrl}
                            alt={build.buildName}
                            referrerPolicy="no-referrer"
                            className="w-16 h-11 rounded-lg object-cover bg-zinc-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                              {build.buildName}
                            </div>
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {build.baseCarName} · {build.installedUpgradeIds.length} mods
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-300 mt-0.5">
                              <span className="font-bold text-red-600 dark:text-red-400">
                                {formatPower(build.tunedCar.hp, unitSystem)}
                              </span>{' '}
                              · 0–60 {build.tunedCar.acceleration060}s · {formatCurrency(build.totalCost)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenBuildInGarage(build);
                              onClose();
                            }}
                            className="h-8 px-3 rounded-lg text-xs font-bold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-red-500 text-zinc-800 dark:text-zinc-200 cursor-pointer"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onCompareBuildStockVsTuned(build);
                              onClose();
                            }}
                            className="h-8 px-3 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <GitCompare className="w-3.5 h-3.5" />
                            <span>Stock vs Tuned</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSavedBuild(build.id)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            title="Delete saved build"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {sectionTab === 'setups' && (
                <div className="space-y-2.5">
                  {savedMatchups.length === 0 ? (
                    <div className="p-6 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-xs text-zinc-500 dark:text-zinc-400">
                      No saved car setups yet. Save your active comparison above or click “Save Matchup” on the Cars tab.
                    </div>
                  ) : (
                    savedMatchups.map((setup) => (
                      <div
                        key={setup.id}
                        className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                            {setup.title}
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            {setup.description} · {setup.carIds.length} vehicles · {setup.createdAt}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadSetup(setup.carIds);
                              onClose();
                            }}
                            className="h-8 px-3 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Load Setup</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSetup(setup.id)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            title="Delete saved setup"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {sectionTab === 'cars' && (
                <div className="space-y-2.5">
                  {userCustomCars.length === 0 ? (
                    <div className="p-6 text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-xs text-zinc-500 dark:text-zinc-400">
                      No custom or AI-added cars saved yet. Add a custom vehicle or use “AI Add Car” to save it straight to your cloud account.
                    </div>
                  ) : (
                    userCustomCars.map((car) => (
                      <div
                        key={car.id}
                        className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={car.imageUrl}
                            alt={`${car.year} ${car.make} ${car.model}`}
                            referrerPolicy="no-referrer"
                            className="w-16 h-11 rounded-lg object-cover bg-zinc-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                              {car.year} {car.make} {car.model}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                              {formatPower(car.hp, unitSystem)} · 0–60 {car.acceleration060}s ·{' '}
                              {formatCurrency(car.price)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadCarToComparison(car);
                              onClose();
                            }}
                            className="h-8 px-3 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Compare</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteUserCar(car.id)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            title="Delete from cloud account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Car } from '../types';
import {
  EngineAudioSynthesizer,
  ExhaustMode,
  inferEngineAudioProfile
} from '../utils/engineAudio';
import { Volume2, VolumeX, Power, Flame, Zap, Sliders } from 'lucide-react';

interface EngineAudioRevPanelProps {
  cars: Car[];
  defaultExhaustMode?: ExhaustMode;
  compact?: boolean;
}

const EXHAUST_MODES: { id: ExhaustMode; label: string; desc: string }[] = [
  { id: 'stock', label: 'Stock OEM', desc: 'Refined factory muffler resonance' },
  { id: 'valved', label: 'Track Valved', desc: 'Open valves + crisp overrun burble' },
  { id: 'titanium', label: 'Titanium Race', desc: 'High-presence straight-pipe crackles' }
];

export const EngineAudioRevPanel: React.FC<EngineAudioRevPanelProps> = ({
  cars,
  defaultExhaustMode = 'valved',
  compact = false
}) => {
  const [selectedCarId, setSelectedCarId] = useState<string>(cars[0]?.id || '');
  const [exhaustMode, setExhaustMode] = useState<ExhaustMode>(defaultExhaustMode);
  const [isEngineOn, setIsEngineOn] = useState<boolean>(false);
  const [isThrottleHeld, setIsThrottleHeld] = useState<boolean>(false);
  const [rpm, setRpm] = useState<number>(850);
  const [volume, setVolume] = useState<number>(0.45);
  const [muted, setMuted] = useState<boolean>(false);

  const synthRef = useRef<EngineAudioSynthesizer | null>(null);
  const rafRef = useRef<number | null>(null);
  const rpmRef = useRef<number>(850);
  const throttleHeldRef = useRef<boolean>(false);
  const blipTargetRef = useRef<number | null>(null);
  const sliderManualRef = useRef<boolean>(false);

  const activeCar = useMemo(() => {
    return cars.find((c) => c.id === selectedCarId) || cars[0];
  }, [cars, selectedCarId]);

  const profile = useMemo(() => {
    return activeCar ? inferEngineAudioProfile(activeCar) : null;
  }, [activeCar]);

  // Keep selectedCarId valid when car list changes
  useEffect(() => {
    if (cars.length > 0 && !cars.some((c) => c.id === selectedCarId)) {
      setSelectedCarId(cars[0].id);
    }
  }, [cars, selectedCarId]);

  // Sync default exhaust mode if parent changes it (e.g. installing exhaust upgrade in Build Garage)
  useEffect(() => {
    setExhaustMode(defaultExhaustMode);
  }, [defaultExhaustMode]);

  // Lazily instantiate synthesizer and dispose on unmount
  useEffect(() => {
    synthRef.current = new EngineAudioSynthesizer();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      synthRef.current?.dispose();
      synthRef.current = null;
    };
  }, []);

  // Restart audio profile when car changes while running
  useEffect(() => {
    if (!profile) return;
    rpmRef.current = profile.idleRpm;
    setRpm(profile.idleRpm);
    blipTargetRef.current = null;
    if (isEngineOn && synthRef.current) {
      synthRef.current.start(profile, exhaustMode, profile.idleRpm);
      synthRef.current.setVolume(muted ? 0 : volume);
    }
  }, [activeCar?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update exhaust mode live
  useEffect(() => {
    synthRef.current?.setExhaustMode(exhaustMode);
  }, [exhaustMode]);

  // Update volume live
  useEffect(() => {
    synthRef.current?.setVolume(muted ? 0 : volume);
  }, [volume, muted]);

  // Physics loop for smooth RPM inertia, redline bounce, and decel fall
  useEffect(() => {
    if (!isEngineOn || !profile) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { idleRpm, redlineRpm } = profile;
      const span = Math.max(1000, redlineRpm - idleRpm);

      if (!sliderManualRef.current) {
        if (throttleHeldRef.current) {
          // Rapid climb toward redline
          const climbRate = span * 1.45;
          rpmRef.current = Math.min(redlineRpm, rpmRef.current + climbRate * dt);
          if (rpmRef.current >= redlineRpm - span * 0.025) {
            // Subtle rev limiter oscillation
            rpmRef.current = redlineRpm - Math.random() * (span * 0.032);
          }
        } else if (blipTargetRef.current !== null) {
          const climbRate = span * 2.2;
          rpmRef.current = Math.min(blipTargetRef.current, rpmRef.current + climbRate * dt);
          if (rpmRef.current >= blipTargetRef.current - 80) {
            blipTargetRef.current = null;
            synthRef.current?.triggerOverrunEffect();
          }
        } else if (rpmRef.current > idleRpm) {
          // Natural engine braking falloff
          const dropRate = span * 0.85;
          rpmRef.current = Math.max(idleRpm, rpmRef.current - dropRate * dt);
        }
      }

      const activeThrottle = throttleHeldRef.current || blipTargetRef.current !== null;
      synthRef.current?.updateRpm(rpmRef.current, activeThrottle);
      setRpm(Math.round(rpmRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isEngineOn, profile]);

  if (!activeCar || !profile) return null;

  const handleToggleIgnition = () => {
    if (!synthRef.current) return;
    if (isEngineOn) {
      synthRef.current.stop();
      setIsEngineOn(false);
      setIsThrottleHeld(false);
      throttleHeldRef.current = false;
      blipTargetRef.current = null;
      rpmRef.current = profile.idleRpm;
      setRpm(profile.idleRpm);
    } else {
      rpmRef.current = profile.idleRpm;
      setRpm(profile.idleRpm);
      synthRef.current.setVolume(muted ? 0 : volume);
      synthRef.current.start(profile, exhaustMode, profile.idleRpm);
      setIsEngineOn(true);
      // Warm startup bark
      blipTargetRef.current = profile.idleRpm + (profile.redlineRpm - profile.idleRpm) * 0.32;
    }
  };

  const handleThrottleDown = () => {
    if (!isEngineOn) {
      handleToggleIgnition();
    }
    sliderManualRef.current = false;
    blipTargetRef.current = null;
    throttleHeldRef.current = true;
    setIsThrottleHeld(true);
  };

  const handleThrottleUp = () => {
    if (throttleHeldRef.current) {
      const norm =
        (rpmRef.current - profile.idleRpm) / Math.max(1, profile.redlineRpm - profile.idleRpm);
      if (norm > 0.45) {
        synthRef.current?.triggerOverrunEffect();
      }
    }
    throttleHeldRef.current = false;
    setIsThrottleHeld(false);
  };

  const handleQuickBlip = () => {
    if (!isEngineOn && synthRef.current) {
      synthRef.current.setVolume(muted ? 0 : volume);
      synthRef.current.start(profile, exhaustMode, profile.idleRpm);
      setIsEngineOn(true);
    }
    sliderManualRef.current = false;
    blipTargetRef.current =
      profile.idleRpm + (profile.redlineRpm - profile.idleRpm) * 0.88;
  };

  const rpmPercent = Math.min(
    100,
    Math.max(0, ((rpm - profile.idleRpm) / Math.max(1, profile.redlineRpm - profile.idleRpm)) * 100)
  );
  const shiftLedCount = 12;
  const activeLeds = isEngineOn ? Math.round((rpmPercent / 100) * shiftLedCount) : 0;

  return (
    <section
      id="engine-audio-rev-studio"
      aria-label="Interactive Engine and Exhaust RPM Audio Studio"
      className="bg-white/95 dark:bg-zinc-900/95 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors"
    >
      <div className="h-[2px] bg-linear-to-r from-red-600 via-amber-500 to-transparent" />

      <div className={`${compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'} space-y-5`}>
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-red-600 dark:text-red-400" />
              <h3 className="font-black italic text-base sm:text-lg text-zinc-900 dark:text-white uppercase font-condensed tracking-wide">
                Engine &amp; Exhaust RPM Audio Studio
              </h3>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Real-time Web Audio acoustic synthesis modeled from each vehicle&apos;s cylinder layout, induction, and exhaust setup.
            </p>
          </div>

          {/* Volume & Ignition Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700">
              <button
                type="button"
                onClick={() => setMuted((prev) => !prev)}
                className="text-zinc-600 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                title={muted ? 'Unmute audio' : 'Mute audio'}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0.05}
                max={0.9}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                className="w-20 accent-red-600 cursor-pointer"
                aria-label="Engine audio volume"
              />
            </div>

            <button
              id="engine-ignition-toggle-btn"
              type="button"
              onClick={handleToggleIgnition}
              className={`h-9 px-4 rounded-xl text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                isEngineOn
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/25'
                  : 'bg-zinc-900 dark:bg-zinc-100 hover:bg-red-600 dark:hover:bg-red-500 text-white dark:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{isEngineOn ? 'Engine Running (Stop)' : 'Start Engine'}</span>
            </button>
          </div>
        </div>

        {/* Vehicle Picker Tabs (when comparing 2+ cars) */}
        {cars.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {cars.map((car) => {
              const isSelected = car.id === activeCar.id;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => setSelectedCarId(car.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-red-600 text-white border-red-500 shadow-xs'
                      : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-red-400'
                  }`}
                >
                  {car.year} {car.make} {car.model}
                </button>
              );
            })}
          </div>
        )}

        {/* Motorsport Cockpit Tachometer Console */}
        <div className="bg-zinc-950 rounded-2xl border border-zinc-800 p-4 sm:p-5 text-white space-y-4">
          {/* Shift Light LED Strip */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-1">
              {Array.from({ length: shiftLedCount }).map((_, idx) => {
                const lit = idx < activeLeds;
                const colorClass =
                  idx < 5
                    ? lit
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : 'bg-zinc-800'
                    : idx < 9
                    ? lit
                      ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                      : 'bg-zinc-800'
                    : lit
                    ? 'bg-red-500 shadow-[0_0_10px_#ef4444]'
                    : 'bg-zinc-800';
                return (
                  <span
                    key={idx}
                    className={`h-2.5 flex-1 rounded-full transition-all duration-75 ${colorClass}`}
                  />
                );
              })}
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 shrink-0">
              {rpmPercent >= 93 && isEngineOn ? (
                <span className="text-red-400 font-black animate-pulse">SHIFT / LIMITER</span>
              ) : (
                profile.label
              )}
            </span>
          </div>

          {/* Digital Tachometer Readout + Exhaust Mode Switch */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 space-y-1">
              <div className="text-[11px] font-mono text-zinc-400 uppercase truncate">
                {activeCar.engine}
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-4xl sm:text-5xl font-black font-mono tabular-nums tracking-tight ${
                    rpmPercent >= 90 && isEngineOn ? 'text-red-500' : 'text-white'
                  }`}
                >
                  {rpm.toLocaleString()}
                </span>
                <span className="text-xs font-mono font-bold text-zinc-400 uppercase">
                  / {profile.redlineRpm.toLocaleString()} RPM
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">{profile.characterNote}</p>
            </div>

            {/* Interactive Controls: Hold-to-Rev + Blip + Exhaust Valve */}
            <div className="md:col-span-7 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  id="hold-to-rev-btn"
                  type="button"
                  onMouseDown={handleThrottleDown}
                  onMouseUp={handleThrottleUp}
                  onMouseLeave={handleThrottleUp}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    handleThrottleDown();
                  }}
                  onTouchEnd={handleThrottleUp}
                  className={`flex-1 min-w-[160px] h-11 px-5 rounded-xl font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all select-none cursor-pointer ${
                    isThrottleHeld
                      ? 'bg-linear-to-r from-amber-500 to-red-600 text-white scale-[0.98] shadow-lg shadow-red-600/40'
                      : 'bg-linear-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-md shadow-red-600/25'
                  }`}
                >
                  <Flame className={`w-4 h-4 ${isThrottleHeld ? 'animate-bounce' : ''}`} />
                  <span>{isThrottleHeld ? 'Wide Open Throttle!' : 'Hold to Rev Engine'}</span>
                </button>

                <button
                  id="quick-rev-blip-btn"
                  type="button"
                  onClick={handleQuickBlip}
                  className="h-11 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Rev Blip</span>
                </button>
              </div>

              {/* Exhaust Valve Mode Selector */}
              {profile.type !== 'ev' && (
                <div className="grid grid-cols-3 gap-1.5">
                  {EXHAUST_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setExhaustMode(m.id)}
                      title={m.desc}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        exhaustMode === m.id
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Direct RPM Scrub Slider */}
          <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400">
              <span className="flex items-center gap-1">
                <Sliders className="w-3 h-3 text-red-500" />
                Manual RPM Sweeper
              </span>
              <span>
                Idle {profile.idleRpm.toLocaleString()} — Redline {profile.redlineRpm.toLocaleString()} RPM
              </span>
            </div>
            <input
              id="engine-rpm-slider"
              type="range"
              min={profile.idleRpm}
              max={profile.redlineRpm}
              step={50}
              value={rpm}
              onMouseDown={() => {
                sliderManualRef.current = true;
                if (!isEngineOn && synthRef.current) {
                  synthRef.current.setVolume(muted ? 0 : volume);
                  synthRef.current.start(profile, exhaustMode, rpm);
                  setIsEngineOn(true);
                }
              }}
              onMouseUp={() => {
                sliderManualRef.current = false;
              }}
              onTouchStart={() => {
                sliderManualRef.current = true;
              }}
              onTouchEnd={() => {
                sliderManualRef.current = false;
              }}
              onChange={(e) => {
                const next = Number(e.target.value);
                rpmRef.current = next;
                setRpm(next);
                synthRef.current?.updateRpm(next, true);
              }}
              className="w-full accent-red-600 cursor-pointer"
              aria-label="Sweep engine RPM"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

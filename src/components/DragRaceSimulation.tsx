import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Car, UnitSystem } from '../types';
import { 
  Flag, 
  Trophy, 
  RotateCcw, 
  Zap, 
  Timer, 
  Flame, 
  Gauge, 
  Play, 
  Square, 
  FastForward, 
  ChevronRight,
  Info
} from 'lucide-react';
import { formatPower, formatWeight, formatSpeed } from '../utils/calculations';

interface DragRaceSimulationProps {
  cars: Car[];
  unitSystem: UnitSystem;
}

type RaceDistance = 'quarter' | 'eighth' | 'sprint060';

interface RaceTelemetry {
  carId: string;
  reactionTime: number; // seconds
  sixtyFootTime: number; // 60ft ET
  threeThirtyTime: number; // 330ft ET
  eighthMileTime: number; // 1/8 mile ET
  eighthMileSpeed: number; // 1/8 mile MPH
  thousandFootTime: number; // 1000ft ET
  quarterMileTime: number; // 1/4 mile ET
  trapSpeed: number; // 1/4 mile MPH
  currentDistance: number; // feet
  currentSpeed: number; // mph
  currentG: number;
  finished: boolean;
  finishTime: number | null;
}

export const DragRaceSimulation: React.FC<DragRaceSimulationProps> = ({
  cars,
  unitSystem
}) => {
  // Only valid cars with acceleration stats
  const validCars = useMemo(() => {
    return cars.filter(c => c && c.acceleration060 > 0);
  }, [cars]);

  // Selected race distance
  const [distanceMode, setDistanceMode] = useState<RaceDistance>('quarter');
  // Race status: idle | staging | countdown | racing | finished
  const [raceStatus, setRaceStatus] = useState<'idle' | 'staging' | 'countdown' | 'racing' | 'finished'>('idle');
  // Tree lights step: 0 (off), 1 (pre-stage), 2 (stage), 3 (amber 1), 4 (amber 2), 5 (amber 3), 6 (green)
  const [treeStep, setTreeStep] = useState<number>(0);
  // Reaction test mode (user manually clicks to launch)
  const [reactionTestEnabled, setReactionTestEnabled] = useState<boolean>(false);
  const [userReactionTime, setUserReactionTime] = useState<number | null>(null);
  const [userFouled, setUserFouled] = useState<boolean>(false);
  // Replay speed multiplier: 1x, 0.5x (slow-mo), 2x
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  // Race elapsed time in seconds
  const [elapsedRaceTime, setElapsedRaceTime] = useState<number>(0);
  // Telemetry map per car
  const [telemetry, setTelemetry] = useState<Record<string, RaceTelemetry>>({});
  // Winner ID
  const [winnerId, setWinnerId] = useState<string | null>(null);

  const requestRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout[]>([]);

  // Target distance in feet
  const targetDistanceFeet = useMemo(() => {
    if (distanceMode === 'eighth') return 660;
    if (distanceMode === 'sprint060') return 400; // rough distance to 60
    return 1320; // 1/4 mile = 1320 ft
  }, [distanceMode]);

  // Target distance name
  const distanceLabel = useMemo(() => {
    if (distanceMode === 'eighth') return '1/8 Mile (660 ft / 201 m)';
    if (distanceMode === 'sprint060') return '0-60 MPH Sprint';
    return '1/4 Mile (1,320 ft / 402 m)';
  }, [distanceMode]);

  // Pre-calculate physics benchmark per car
  const carPhysics = useMemo(() => {
    const map: Record<string, {
      zeroSixty: number;
      quarterEt: number;
      trapSpeedMph: number;
      launchMultiplier: number;
      sixtyFootEst: number;
      eighthEtEst: number;
      eighthSpeedEst: number;
    }> = {};

    validCars.forEach(car => {
      const zeroSixty = Math.max(1.5, car.acceleration060 || 3.2);
      const quarterEt = Math.max(8.5, car.quarterMile || 11.2);
      // Realistic trap speed based on power, weight and quarter time
      const theoreticalTrap = 228 * Math.cbrt(car.hp / Math.max(2000, car.weight));
      const trapSpeedMph = Math.round(Math.max(105, Math.min(car.maxSpeed || 205, theoreticalTrap)));

      // Drivetrain launch modifier
      let launchMultiplier = 1.0;
      if (car.drivetrain === 'AWD') launchMultiplier = 1.15; // instantaneous dig
      else if (car.drivetrain === 'FWD') launchMultiplier = 0.88; // front wheel spin

      const sixtyFootEst = Number((1.7 / (launchMultiplier * (3.5 / zeroSixty))).toFixed(3));
      const eighthEtEst = Number((quarterEt * 0.64).toFixed(3));
      const eighthSpeedEst = Math.round(trapSpeedMph * 0.79);

      map[car.id] = {
        zeroSixty,
        quarterEt,
        trapSpeedMph,
        launchMultiplier,
        sixtyFootEst,
        eighthEtEst,
        eighthSpeedEst
      };
    });

    return map;
  }, [validCars]);

  // Initialize telemetry
  const initializeTelemetry = () => {
    const init: Record<string, RaceTelemetry> = {};
    validCars.forEach(car => {
      const p = carPhysics[car.id];
      init[car.id] = {
        carId: car.id,
        reactionTime: 0.150 + Math.random() * 0.08, // typical pro driver R/T 0.150s - 0.230s
        sixtyFootTime: p ? p.sixtyFootEst : 1.75,
        threeThirtyTime: p ? +(p.quarterEt * 0.42).toFixed(3) : 4.65,
        eighthMileTime: p ? p.eighthEtEst : 7.20,
        eighthMileSpeed: p ? p.eighthSpeedEst : 102,
        thousandFootTime: p ? +(p.quarterEt * 0.82).toFixed(3) : 9.25,
        quarterMileTime: p ? p.quarterEt : 11.2,
        trapSpeed: p ? p.trapSpeedMph : 125,
        currentDistance: 0,
        currentSpeed: 0,
        currentG: 0,
        finished: false,
        finishTime: null
      };
    });
    setTelemetry(init);
    setWinnerId(null);
    setElapsedRaceTime(0);
    setUserReactionTime(null);
    setUserFouled(false);
  };

  useEffect(() => {
    initializeTelemetry();
  }, [validCars, distanceMode]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      countdownTimerRef.current.forEach(t => clearTimeout(t));
    };
  }, []);

  // Compute position, speed, and distance at elapsed time `t`
  const getCarProgressAtTime = (carId: string, tSec: number) => {
    const p = carPhysics[carId];
    if (!p) return { distance: 0, speed: 0, g: 0, finished: false };

    const t = Math.max(0, tSec);
    const z60 = p.zeroSixty;
    const qEt = p.quarterEt;
    const trapFps = p.trapSpeedMph * 1.46667; // 1 mph = 1.46667 ft/s
    const sixtyFps = 60 * 1.46667;

    let dist = 0;
    let speedMph = 0;
    let gForce = 0;

    if (t === 0) {
      return { distance: 0, speed: 0, g: 0, finished: false };
    }

    if (t <= z60) {
      // 0 to 60 launch phase
      const fraction = t / z60;
      speedMph = 60 * Math.pow(fraction, 0.78);
      dist = 0.5 * (speedMph * 1.46667) * t;
      gForce = Number(((60 * 0.44704) / (z60 * 9.81)).toFixed(2));
    } else {
      // Post-60 phase pulling to trap speed
      const fraction = Math.min(1.0, (t - z60) / Math.max(0.5, qEt - z60));
      speedMph = 60 + (p.trapSpeedMph - 60) * Math.pow(fraction, 0.85);
      
      const distAt60 = 0.5 * sixtyFps * z60;
      const additionalDist = (sixtyFps + speedMph * 1.46667) * 0.5 * (t - z60);
      dist = distAt60 + additionalDist;
      gForce = Number((0.6 * Math.max(0.2, 1 - fraction)).toFixed(2));
    }

    let finished = false;
    if (distanceMode === 'sprint060') {
      finished = speedMph >= 60;
    } else {
      finished = dist >= targetDistanceFeet;
    }

    if (finished) {
      dist = targetDistanceFeet;
      speedMph = p.trapSpeedMph;
      gForce = 0;
    }

    return {
      distance: Math.min(targetDistanceFeet, dist),
      speed: Math.round(speedMph),
      g: gForce,
      finished
    };
  };

  // Start Race Sequence (Tree countdown)
  const handleStartRace = () => {
    if (validCars.length === 0) return;

    // Reset previous
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    countdownTimerRef.current.forEach(t => clearTimeout(t));
    countdownTimerRef.current = [];

    initializeTelemetry();
    setRaceStatus('staging');
    setTreeStep(1); // Pre-stage

    // Step 2: Stage (400ms)
    const t1 = setTimeout(() => {
      setTreeStep(2);
    }, 450);

    // Step 3: Amber 1 (900ms)
    const t2 = setTimeout(() => {
      setTreeStep(3);
    }, 1100);

    // Step 4: Amber 2 (1400ms)
    const t3 = setTimeout(() => {
      setTreeStep(4);
    }, 1600);

    // Step 5: Amber 3 (1900ms)
    const t4 = setTimeout(() => {
      setTreeStep(5);
    }, 2100);

    // Step 6: Green Light! (2600ms) -> Launch cars!
    const t5 = setTimeout(() => {
      setTreeStep(6);
      launchAnimation();
    }, 2600);

    countdownTimerRef.current = [t1, t2, t3, t4, t5];
  };

  // User Reaction launch test button
  const handleUserReactionClick = () => {
    if (raceStatus === 'staging' || (raceStatus === 'countdown' && treeStep < 6)) {
      // Jumped the start! Red light!
      setUserFouled(true);
      setTreeStep(7); // Red light
      return;
    }
    if (treeStep === 6 && userReactionTime === null) {
      const now = performance.now();
      const greenTime = startTimeRef.current || now;
      const rt = Math.max(0.001, (now - greenTime) / 1000);
      setUserReactionTime(Number(rt.toFixed(3)));
    }
  };

  // Launch the cars
  const launchAnimation = () => {
    setRaceStatus('racing');
    startTimeRef.current = performance.now();

    let firstFinisher: string | null = null;
    let localTelemetry: Record<string, RaceTelemetry> = {};

    // Get current telemetry state
    setTelemetry(prev => {
      localTelemetry = { ...prev };
      return prev;
    });

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const realElapsed = (timestamp - startTimeRef.current) / 1000;
      const simElapsed = realElapsed * playbackSpeed;

      setElapsedRaceTime(simElapsed);

      let allFinished = true;
      const nextTelemetry = { ...localTelemetry };

      validCars.forEach(car => {
        // Individual reaction time offset
        const carRt = nextTelemetry[car.id]?.reactionTime || 0.18;
        const carEffectiveTime = Math.max(0, simElapsed - carRt);

        const progress = getCarProgressAtTime(car.id, carEffectiveTime);
        const prevCar = nextTelemetry[car.id];

        if (!prevCar.finished && progress.finished) {
          if (!firstFinisher) {
            firstFinisher = car.id;
            setWinnerId(car.id);
          }
        }

        if (!progress.finished) {
          allFinished = false;
        }

        nextTelemetry[car.id] = {
          ...prevCar,
          currentDistance: progress.distance,
          currentSpeed: progress.speed,
          currentG: progress.g,
          finished: progress.finished,
          finishTime: progress.finished ? (prevCar.finishTime || Number(simElapsed.toFixed(3))) : null
        };
      });

      localTelemetry = nextTelemetry;
      setTelemetry(nextTelemetry);

      if (!allFinished) {
        requestRef.current = requestAnimationFrame(animate);
      } else {
        setRaceStatus('finished');
      }
    };

    requestRef.current = requestAnimationFrame(animate);
  };

  const handleResetRace = () => {
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    countdownTimerRef.current.forEach(t => clearTimeout(t));
    countdownTimerRef.current = [];
    setRaceStatus('idle');
    setTreeStep(0);
    initializeTelemetry();
  };

  const winningCar = validCars.find(c => c.id === winnerId);
  const isMetric = unitSystem === 'metric';

  if (validCars.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-8 border border-zinc-200 dark:border-zinc-800 text-center">
        <Flag className="w-10 h-10 text-zinc-400 mx-auto mb-2" />
        <h3 className="font-bold text-zinc-900 dark:text-white text-base">Select vehicles to simulate a drag race</h3>
        <p className="text-zinc-500 text-xs mt-1">Add at least two performance cars to the comparison matrix above to ignite the drag strip.</p>
      </div>
    );
  }

  return (
    <div 
      id="drag-race-simulation-container" 
      className="bg-white dark:bg-zinc-900 rounded-2xl border-2 border-red-500/30 overflow-hidden shadow-lg transition-colors space-y-0"
    >
      {/* Top Dragstrip Stadium Header */}
      <div className="p-5 bg-linear-to-r from-zinc-950 via-zinc-900 to-red-950 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-600 text-white flex items-center gap-1 shadow-sm">
              <Flame className="w-3 h-3" />
              Apex Dragstrip Simulator
            </span>
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-widest">
              Live Physics & Launch Dynamics
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black font-condensed uppercase tracking-tight text-white mt-1 flex items-center gap-2">
            <span>Quarter-Mile Head-To-Head Drag Race</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Real dynamic launch modeling: AWD dig traction, flat-out horsepower curve, power-to-weight trap speed, and official NHRA timeslips.
          </p>
        </div>

        {/* Distance Selector Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-zinc-800/80 rounded-xl border border-white/10 text-xs font-semibold">
            <button
              onClick={() => {
                handleResetRace();
                setDistanceMode('quarter');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                distanceMode === 'quarter'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              1/4 Mile (402m)
            </button>
            <button
              onClick={() => {
                handleResetRace();
                setDistanceMode('eighth');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                distanceMode === 'eighth'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              1/8 Mile (201m)
            </button>
            <button
              onClick={() => {
                handleResetRace();
                setDistanceMode('sprint060');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                distanceMode === 'sprint060'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              0-60 Sprint
            </button>
          </div>
        </div>
      </div>

      {/* Main Dragstrip Arena */}
      <div className="p-5 sm:p-6 space-y-6">
        {/* Race Control Toolbar + Christmas Tree */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 bg-zinc-950 p-4 rounded-2xl border border-zinc-800 text-white">
          {/* Christmas Tree Display */}
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-center bg-zinc-900 px-3 py-2 rounded-xl border border-zinc-700 shadow-inner">
              <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest mb-1.5">Pro Tree</span>
              
              {/* Pre-Stage / Stage (Blue/White) */}
              <div className="flex gap-2 mb-1.5">
                <span className={`w-3 h-3 rounded-full border border-blue-300/40 transition-all ${treeStep >= 1 ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-zinc-800'}`} />
                <span className={`w-3 h-3 rounded-full border border-blue-300/40 transition-all ${treeStep >= 2 ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-zinc-800'}`} />
              </div>

              {/* Amber 1, 2, 3 (Yellow) */}
              <div className="space-y-1 mb-1.5">
                <div className={`w-5 h-5 rounded-full border border-amber-500/40 transition-all ${treeStep >= 3 ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]' : 'bg-zinc-800'}`} />
                <div className={`w-5 h-5 rounded-full border border-amber-500/40 transition-all ${treeStep >= 4 ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]' : 'bg-zinc-800'}`} />
                <div className={`w-5 h-5 rounded-full border border-amber-500/40 transition-all ${treeStep >= 5 ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]' : 'bg-zinc-800'}`} />
              </div>

              {/* Green (GO) & Red (FOUL) */}
              <div className="flex gap-2">
                <div className={`w-6 h-6 rounded-full border border-emerald-500/50 transition-all ${treeStep === 6 ? 'bg-emerald-400 shadow-[0_0_16px_#34d399] animate-pulse' : 'bg-zinc-800'}`} />
                <div className={`w-6 h-6 rounded-full border border-red-500/50 transition-all ${treeStep === 7 || userFouled ? 'bg-red-600 shadow-[0_0_16px_#ef4444]' : 'bg-zinc-800'}`} />
              </div>
            </div>

            {/* Live Clock & Track Telemetry */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${
                  raceStatus === 'racing' ? 'bg-emerald-500 animate-ping' : 
                  raceStatus === 'staging' ? 'bg-amber-500 animate-pulse' : 
                  raceStatus === 'finished' ? 'bg-red-500' : 'bg-zinc-600'
                }`} />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
                  Track Status: <span className="text-white">{raceStatus.toUpperCase()}</span>
                </span>
              </div>
              <div className="text-3xl font-black font-mono text-amber-400">
                {elapsedRaceTime.toFixed(3)}s
              </div>
              <div className="text-[11px] text-zinc-400 font-mono">
                Strip Distance: {distanceLabel}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Reaction Challenge Toggle */}
            <button
              onClick={() => setReactionTestEnabled(prev => !prev)}
              className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
                reactionTestEnabled
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-white'
              }`}
              title="Test your human reaction time when green drops"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>{reactionTestEnabled ? 'Reaction Test: ON' : 'Reaction Test: OFF'}</span>
            </button>

            {/* Playback speed toggle */}
            <div className="flex items-center bg-zinc-900 p-0.5 rounded-xl border border-zinc-700 text-xs font-bold text-zinc-400">
              <button
                onClick={() => setPlaybackSpeed(0.5)}
                className={`px-2 py-1.5 rounded-lg transition-colors cursor-pointer ${playbackSpeed === 0.5 ? 'bg-red-600 text-white' : 'hover:text-white'}`}
                title="Slow-motion replay (0.5x)"
              >
                0.5x
              </button>
              <button
                onClick={() => setPlaybackSpeed(1)}
                className={`px-2 py-1.5 rounded-lg transition-colors cursor-pointer ${playbackSpeed === 1 ? 'bg-red-600 text-white' : 'hover:text-white'}`}
                title="Normal speed (1x)"
              >
                1.0x
              </button>
              <button
                onClick={() => setPlaybackSpeed(2)}
                className={`px-2 py-1.5 rounded-lg transition-colors cursor-pointer ${playbackSpeed === 2 ? 'bg-red-600 text-white' : 'hover:text-white'}`}
                title="Fast forward (2x)"
              >
                2.0x
              </button>
            </div>

            {/* Reset Button */}
            <button
              id="reset-drag-race-btn"
              onClick={handleResetRace}
              disabled={raceStatus === 'idle'}
              className="px-3.5 py-2.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-white font-bold text-xs uppercase rounded-xl transition-all border border-zinc-700 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            {/* Main Launch / Fire Button */}
            {reactionTestEnabled && raceStatus === 'staging' ? (
              <button
                id="human-launch-trigger-btn"
                onClick={handleUserReactionClick}
                className="px-6 py-2.5 bg-linear-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-black text-sm uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer animate-pulse"
              >
                <Zap className="w-4 h-4 fill-black" />
                <span>HIT THE GAS! (DROP CLUTCH)</span>
              </button>
            ) : (
              <button
                id="start-drag-race-btn"
                onClick={handleStartRace}
                disabled={raceStatus === 'staging' || raceStatus === 'racing'}
                className="px-6 py-2.5 bg-linear-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 disabled:opacity-40 text-white font-black text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-red-600/30 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>{raceStatus === 'finished' ? 'Re-Race' : 'Launch Drag Race'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Reaction Test Result Badge */}
        {userReactionTime !== null && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="font-bold">Your Human Driver Reaction Time (R/T):</span>
              <span className="font-mono text-sm font-black text-red-600 dark:text-red-400">{userReactionTime}s</span>
            </div>
            <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              {userReactionTime < 0.20 ? '⚡ Pro-Tree Reflexes!' : userReactionTime < 0.35 ? 'Good Street Launch' : 'Slightly Sleeping on the Tree'}
            </span>
          </div>
        )}

        {userFouled && (
          <div className="p-3 bg-red-100 dark:bg-red-950/60 border border-red-400 text-red-700 dark:text-red-300 text-xs rounded-xl flex items-center gap-2 font-bold animate-pulse">
            <span className="w-3 h-3 rounded-full bg-red-600" />
            <span>RED LIGHT FOUL! You launched before the green light turned on! Reset and wait for green.</span>
          </div>
        )}

        {/* Visual Dragstrip Tracks Container */}
        <div className="relative bg-zinc-950 rounded-2xl border-2 border-zinc-800 p-4 sm:p-6 overflow-hidden select-none shadow-2xl">
          {/* Surface Texture: Rubber Burnout marks, lane lines */}
          <div className="absolute inset-0 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

          {/* Distance Markers at Top of Strip */}
          <div className="relative h-6 border-b border-zinc-700 mb-4 flex items-center justify-between text-[10px] font-mono font-bold text-zinc-500 uppercase px-2">
            <span className="text-zinc-300">START (0 ft)</span>
            <span className="hidden sm:inline text-zinc-400">60 ft (Launch)</span>
            <span className="hidden md:inline text-zinc-400">330 ft</span>
            <span className="text-zinc-400">660 ft (1/8 Mile)</span>
            <span className="hidden md:inline text-zinc-400">1,000 ft</span>
            <span className="text-red-400 font-black">FINISH ({distanceLabel})</span>
          </div>

          {/* Individual Racing Lanes */}
          <div className="space-y-4 relative">
            {validCars.map((car, idx) => {
              const carTelem = telemetry[car.id] || {
                currentDistance: 0,
                currentSpeed: 0,
                currentG: 0,
                finished: false
              };
              const isWinner = winnerId === car.id;
              const percentDistance = Math.min(100, (carTelem.currentDistance / targetDistanceFeet) * 100);
              const speedFormatted = isMetric 
                ? `${Math.round(carTelem.currentSpeed * 1.60934)} km/h` 
                : `${carTelem.currentSpeed} mph`;

              return (
                <div 
                  key={car.id} 
                  id={`drag-lane-${idx}`}
                  className={`relative p-3 rounded-xl border transition-all ${
                    isWinner
                      ? 'bg-red-950/30 border-amber-500/80 ring-2 ring-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                      : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {/* Lane Header Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-1.5 border-b border-zinc-800/80 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-zinc-800 border border-zinc-700 text-white font-mono font-black text-[10px] flex items-center justify-center">
                        L{idx + 1}
                      </span>
                      <span className="font-bold text-white font-condensed uppercase tracking-wide text-sm">
                        {car.year} {car.make} {car.model}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300 border border-zinc-700">
                        {car.drivetrain} • {car.hp} HP
                      </span>
                      {car.isAiGenerated && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-red-600/80 text-white">
                          AI Spec
                        </span>
                      )}
                    </div>

                    {/* Live Telemetry Display */}
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <div className="text-zinc-400">
                        Speed: <span className="font-bold text-white text-sm">{speedFormatted}</span>
                      </div>
                      <div className="text-zinc-400">
                        Dist: <span className="text-zinc-200">{Math.round(carTelem.currentDistance)} ft</span>
                      </div>
                      <div className="text-zinc-400 hidden sm:inline">
                        G-Force: <span className="text-amber-400">{carTelem.currentG}G</span>
                      </div>

                      {isWinner && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400 text-zinc-950 font-black text-[10px] uppercase flex items-center gap-1 shadow-md animate-bounce">
                          <Trophy className="w-3 h-3 fill-zinc-950" />
                          WINNER!
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Strip Track Graphic */}
                  <div className="relative h-14 bg-zinc-950 rounded-lg border border-zinc-800/90 overflow-hidden flex items-center">
                    {/* Asphalt Center Strip Dash Line */}
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-zinc-800 pointer-events-none" />

                    {/* Checkered Finish Line at the end */}
                    <div className="absolute right-0 top-0 bottom-0 w-6 bg-[repeating-linear-gradient(45deg,#000,#000_6px,#fff_6px,#fff_12px)] opacity-60 border-l-2 border-red-500" />

                    {/* Car Position Slider */}
                    <div 
                      className="absolute top-1/2 -translate-y-1/2 transition-transform duration-75 flex items-center"
                      style={{
                        left: `${percentDistance}%`,
                        transform: `translate(-${percentDistance}%, -50%)`
                      }}
                    >
                      {/* Exhaust flame & tire smoke animation when accelerating */}
                      {raceStatus === 'racing' && carTelem.currentSpeed > 5 && !carTelem.finished && (
                        <div className="absolute -left-5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                          <span className="w-4 h-2 bg-linear-to-l from-amber-500 via-orange-600 to-transparent rounded-full blur-[1px] animate-pulse" />
                          <span className="w-2 h-2 bg-white/20 rounded-full blur-[2px] -ml-2" />
                        </div>
                      )}

                      {/* Moving Car Avatar Container */}
                      <div className="relative flex items-center bg-zinc-900 border border-zinc-700 rounded-lg p-1 shadow-xl shrink-0 group">
                        <img 
                          src={car.imageUrl} 
                          alt={car.model} 
                          className="w-16 h-9 object-cover rounded shadow-inner"
                          onError={(e) => {
                            e.currentTarget.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=400&q=80';
                          }}
                        />
                        <div className="ml-2 pr-1.5 hidden sm:block">
                          <span className="text-[10px] font-bold text-white block truncate max-w-[90px]">{car.model}</span>
                          <span className="text-[9px] font-mono text-amber-400 block font-bold">{speedFormatted}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Official Drag Timeslip Receipts (Shown when race finishes or in progress) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
              <h3 className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-wider font-condensed">
                Official NHRA-Standard Drag Timeslip Slips
              </h3>
            </div>
            {winningCar && (
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-md border border-emerald-300 dark:border-emerald-800">
                P1 Winner: {winningCar.year} {winningCar.make} {winningCar.model}
              </span>
            )}
          </div>

          <div className={`grid gap-4 ${
            validCars.length === 2 ? 'grid-cols-1 md:grid-cols-2' :
            validCars.length === 3 ? 'grid-cols-1 md:grid-cols-3' :
            'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}>
            {validCars.map((car, idx) => {
              const t = telemetry[car.id];
              const isWinner = winnerId === car.id;
              const p = carPhysics[car.id];

              return (
                <div 
                  key={car.id}
                  id={`timeslip-${car.id}`}
                  className={`bg-zinc-50 dark:bg-zinc-950 p-4 rounded-xl border font-mono text-xs shadow-inner relative overflow-hidden ${
                    isWinner 
                      ? 'border-amber-400 dark:border-amber-500/80 ring-1 ring-amber-400/30' 
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  {/* Timeslip Header */}
                  <div className="text-center pb-2 mb-2 border-b border-dashed border-zinc-300 dark:border-zinc-800 space-y-0.5">
                    <span className="font-black text-[11px] text-zinc-900 dark:text-zinc-100 uppercase block tracking-wider font-sans">
                      APEX NATIONAL SPEEDWAY
                    </span>
                    <span className="text-[10px] text-zinc-500 block">LANE {idx + 1} • {car.make} {car.model}</span>
                    <span className="text-[9px] text-zinc-400 block">{car.year} • {car.trim}</span>
                  </div>

                  {/* Timeslip Breakdown Table */}
                  <div className="space-y-1 text-zinc-700 dark:text-zinc-300 text-[11px]">
                    <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                      <span className="text-zinc-500">R / T:</span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">{t?.reactionTime ? t.reactionTime.toFixed(3) : '0.000'}s</span>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                      <span className="text-zinc-500">60 FT:</span>
                      <span className="font-bold">{t?.sixtyFootTime}s</span>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                      <span className="text-zinc-500">330 FT:</span>
                      <span>{t?.threeThirtyTime}s</span>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                      <span className="text-zinc-500">1/8 ET:</span>
                      <span className="font-bold">{t?.eighthMileTime}s</span>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                      <span className="text-zinc-500">1/8 MPH:</span>
                      <span>{isMetric ? `${Math.round((t?.eighthMileSpeed || 0) * 1.60934)} km/h` : `${t?.eighthMileSpeed} mph`}</span>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                      <span className="text-zinc-500">1,000 FT:</span>
                      <span>{t?.thousandFootTime}s</span>
                    </div>

                    {/* Quarter Mile Official Final */}
                    <div className="flex justify-between items-center py-1 bg-red-50 dark:bg-red-950/40 px-1 rounded border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300 font-bold mt-1">
                      <span>1/4 ET:</span>
                      <span className="text-sm font-black">{t?.quarterMileTime}s</span>
                    </div>

                    <div className="flex justify-between items-center py-1 bg-zinc-100 dark:bg-zinc-800 px-1 rounded text-zinc-900 dark:text-white font-bold">
                      <span className="text-zinc-500">1/4 SPEED:</span>
                      <span>{isMetric ? `${Math.round((t?.trapSpeed || 0) * 1.60934)} km/h` : `${t?.trapSpeed} mph`}</span>
                    </div>
                  </div>

                  {/* Winner Stamp */}
                  {isWinner && (
                    <div className="mt-3 text-center py-1 bg-amber-400 text-black font-black uppercase text-xs rounded-md shadow-xs">
                      ★ 1ST PLACE WINNER ★
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

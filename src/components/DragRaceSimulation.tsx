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
import { CircuitTrackSimulator } from './CircuitTrackSimulator';

interface DragRaceSimulationProps {
  cars: Car[];
  unitSystem: UnitSystem;
}

type RaceDistance = 'quarter' | 'half' | 'roll60130' | 'eighth' | 'sprint060' | 'circuit';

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
  halfMileTime: number; // 1/2 mile ET
  halfMileSpeed: number; // 1/2 mile MPH
  roll60100Time: number; // 60-100 mph ET
  roll100130Time: number; // 100-130 mph ET
  roll60130Time: number; // 60-130 mph total ET
  rollPullDistanceFt: number; // feet covered during 60-130 pull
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
    if (distanceMode === 'half') return 2640; // 1/2 mile = 2,640 ft
    if (distanceMode === 'eighth') return 660;
    if (distanceMode === 'sprint060') return 400; // rough distance to 60
    if (distanceMode === 'roll60130') return 2200; // reference pull track scale
    return 1320; // 1/4 mile = 1320 ft
  }, [distanceMode]);

  // Target distance name
  const distanceLabel = useMemo(() => {
    if (distanceMode === 'half') return '1/2 Mile (2,640 ft / 805 m)';
    if (distanceMode === 'roll60130') {
      return unitSystem === 'metric'
        ? '97–209 km/h Roll Race (60–130 mph)'
        : '60–130 MPH Roll Race (Rolling Hit)';
    }
    if (distanceMode === 'eighth') return '1/8 Mile (660 ft / 201 m)';
    if (distanceMode === 'sprint060') return unitSystem === 'metric' ? '0–97 km/h (0–60 mph) Sprint' : '0–60 MPH Sprint';
    return '1/4 Mile (1,320 ft / 402 m)';
  }, [distanceMode, unitSystem]);

  // Pre-calculate physics benchmark per car
  const carPhysics = useMemo(() => {
    const map: Record<string, {
      zeroSixty: number;
      quarterEt: number;
      trapSpeedMph: number;
      halfMileEt: number;
      halfMileSpeedMph: number;
      roll60100Et: number;
      roll100130Et: number;
      roll60130Et: number;
      rollPullDistFt: number;
      launchMultiplier: number;
      sixtyFootEst: number;
      eighthEtEst: number;
      eighthSpeedEst: number;
      maxSpeedMph: number;
    }> = {};

    validCars.forEach(car => {
      const zeroSixty = Math.max(1.5, car.acceleration060 || 3.2);
      const quarterEt = Math.max(8.5, car.quarterMile || 11.2);
      const maxSpeedMph = Math.max(132, car.maxSpeed || 205);
      const weightLbs = Math.max(2000, car.weight || 3400);
      const hp = Math.max(150, car.hp || 400);

      // Realistic 1/4-mile trap speed based on power, weight and quarter time
      const theoreticalTrap = 228 * Math.cbrt(hp / weightLbs);
      const trapSpeedMph = Math.round(Math.max(105, Math.min(maxSpeedMph, theoreticalTrap)));

      // Drivetrain launch modifier (affects dig only, NOT roll race)
      let launchMultiplier = 1.0;
      if (car.drivetrain === 'AWD') launchMultiplier = 1.15;
      else if (car.drivetrain === 'FWD') launchMultiplier = 0.88;

      const sixtyFootEst = Number((1.7 / (launchMultiplier * (3.5 / zeroSixty))).toFixed(3));
      const eighthEtEst = Number((quarterEt * 0.64).toFixed(3));
      const eighthSpeedEst = Math.round(trapSpeedMph * 0.79);

      // Aerodynamic drag penalty at high speed (heavy high-downforce wings add drag above 115 mph)
      const downforceDragFactor = 1 + Math.min(0.14, Math.max(0, (car.downforce || 0) - 450) / 14000);
      const isEv = car.category === 'Electric/EV' || car.engine.toLowerCase().includes('electric') || car.engine.toLowerCase().includes('motor');
      const highSpeedEvFactor = isEv && !car.model.toLowerCase().includes('nevera') && !car.model.toLowerCase().includes('plaid') ? 1.08 : 1.0;

      // Standing 1/2-mile physics (additional 1,320 ft starting at 1/4-mile trap speed)
      const rawHalfTrap = trapSpeedMph * (1.205 / Math.sqrt(downforceDragFactor));
      const halfMileSpeedMph = Math.round(
        Math.min(maxSpeedMph, Math.max(trapSpeedMph + 12, rawHalfTrap))
      );
      const avgSecondQuarterFps = ((trapSpeedMph + halfMileSpeedMph) * 0.5) * 1.46667;
      const secondQuarterSec = 1320 / Math.max(150, avgSecondQuarterFps);
      const halfMileEt = Number((quarterEt + secondQuarterSec).toFixed(3));

      // 60-130 MPH Roll Race physics (pure high-speed power-to-weight + aero drag, zero launch dig advantage)
      const lbsPerHp = weightLbs / hp;
      // Calibrated against real Dragy 60-130 times:
      // ~3.5 lbs/hp (1000hp hypercar) => ~3.6s; ~5.0 lbs/hp (750S/765LT) => ~4.8s;
      // ~6.2 lbs/hp (Z06/GT3 RS) => ~6.8-7.4s; ~8.5 lbs/hp (Supra/M4) => ~9.4s; ~12 lbs/hp => ~14.5s
      const rawRoll60130 = Math.max(
        2.6,
        Math.min(22.5, (0.68 * Math.pow(lbsPerHp, 1.18)) * downforceDragFactor * highSpeedEvFactor)
      );
      const roll60130Et = Number(rawRoll60130.toFixed(2));
      const roll60100Et = Number((roll60130Et * 0.435).toFixed(2));
      const roll100130Et = Number((roll60130Et - roll60100Et).toFixed(2));
      // Average speed during 60-130 pull ~98.5 mph (144.5 ft/s)
      const rollPullDistFt = Math.round(roll60130Et * 98.5 * 1.46667);

      map[car.id] = {
        zeroSixty,
        quarterEt,
        trapSpeedMph,
        halfMileEt,
        halfMileSpeedMph,
        roll60100Et,
        roll100130Et,
        roll60130Et,
        rollPullDistFt,
        launchMultiplier,
        sixtyFootEst,
        eighthEtEst,
        eighthSpeedEst,
        maxSpeedMph
      };
    });

    return map;
  }, [validCars]);

  // Build fresh telemetry snapshot synchronously
  const buildInitialTelemetry = (): Record<string, RaceTelemetry> => {
    const init: Record<string, RaceTelemetry> = {};
    const isRoll = distanceMode === 'roll60130';
    validCars.forEach(car => {
      const p = carPhysics[car.id];
      init[car.id] = {
        carId: car.id,
        reactionTime: isRoll
          ? Number((0.060 + Math.random() * 0.05).toFixed(3)) // rolling honk hit sync
          : Number((0.150 + Math.random() * 0.08).toFixed(3)), // typical pro driver R/T
        sixtyFootTime: p ? p.sixtyFootEst : 1.75,
        threeThirtyTime: p ? +(p.quarterEt * 0.42).toFixed(3) : 4.65,
        eighthMileTime: p ? p.eighthEtEst : 7.20,
        eighthMileSpeed: p ? p.eighthSpeedEst : 102,
        thousandFootTime: p ? +(p.quarterEt * 0.82).toFixed(3) : 9.25,
        quarterMileTime: p ? p.quarterEt : 11.2,
        trapSpeed: p ? p.trapSpeedMph : 125,
        halfMileTime: p ? p.halfMileEt : 17.5,
        halfMileSpeed: p ? p.halfMileSpeedMph : 155,
        roll60100Time: p ? p.roll60100Et : 3.5,
        roll100130Time: p ? p.roll100130Et : 4.5,
        roll60130Time: p ? p.roll60130Et : 8.0,
        rollPullDistanceFt: p ? p.rollPullDistFt : 1150,
        currentDistance: 0,
        currentSpeed: isRoll ? 60 : 0,
        currentG: 0,
        finished: false,
        finishTime: null
      };
    });
    return init;
  };

  // Initialize telemetry
  const initializeTelemetry = () => {
    const init = buildInitialTelemetry();
    setTelemetry(init);
    setWinnerId(null);
    setElapsedRaceTime(0);
    setUserReactionTime(null);
    setUserFouled(false);
    return init;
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
    if (!p) return { distance: 0, speed: 0, g: 0, finished: false, progressPct: 0 };

    const t = Math.max(0, tSec);

    // 60-130 MPH Roll Race physics curve
    if (distanceMode === 'roll60130') {
      if (t === 0) {
        return { distance: 0, speed: 60, g: 0, finished: false, progressPct: 0 };
      }
      const frac = Math.min(1, t / Math.max(1.5, p.roll60130Et));
      // Accelerating strongly 60->100 then tapering against aerodynamic drag 100->130
      const speedCurve = Math.pow(frac, 0.84);
      const speedMph = 60 + 70 * speedCurve;
      const distFt = Math.round(p.rollPullDistFt * Math.pow(frac, 1.06));
      const instantG = frac >= 1
        ? 0
        : Number(Math.max(0.18, ((70 * 0.44704) / (p.roll60130Et * 9.81)) * (1.22 - 0.45 * frac)).toFixed(2));
      const finished = frac >= 1;
      return {
        distance: finished ? p.rollPullDistFt : distFt,
        speed: finished ? 130 : Math.round(speedMph),
        g: instantG,
        finished,
        progressPct: Math.min(100, speedCurve * 100)
      };
    }

    const z60 = p.zeroSixty;
    const qEt = p.quarterEt;
    const sixtyFps = 60 * 1.46667;

    let dist = 0;
    let speedMph = 0;
    let gForce = 0;

    if (t === 0) {
      return { distance: 0, speed: 0, g: 0, finished: false, progressPct: 0 };
    }

    if (t <= z60) {
      // 0 to 60 launch phase
      const fraction = t / z60;
      speedMph = 60 * Math.pow(fraction, 0.78);
      dist = 0.5 * (speedMph * 1.46667) * t;
      gForce = Number(((60 * 0.44704) / (z60 * 9.81)).toFixed(2));
    } else if (t <= qEt || distanceMode !== 'half') {
      // Post-60 phase pulling through 1/4 mile
      const fraction = Math.min(1.0, (t - z60) / Math.max(0.5, qEt - z60));
      speedMph = 60 + (p.trapSpeedMph - 60) * Math.pow(fraction, 0.85);
      
      const distAt60 = 0.5 * sixtyFps * z60;
      const additionalDist = (sixtyFps + speedMph * 1.46667) * 0.5 * (t - z60);
      dist = distAt60 + additionalDist;
      gForce = Number((0.62 * Math.max(0.22, 1 - fraction * 0.75)).toFixed(2));
    } else {
      // 1/4 mile to 1/2 mile top-end aero pull
      const halfPhaseDuration = Math.max(1.5, p.halfMileEt - qEt);
      const halfFrac = Math.min(1.0, (t - qEt) / halfPhaseDuration);
      speedMph = p.trapSpeedMph + (p.halfMileSpeedMph - p.trapSpeedMph) * Math.pow(halfFrac, 0.72);
      const avgFps = ((p.trapSpeedMph + speedMph) * 0.5) * 1.46667;
      dist = 1320 + avgFps * (t - qEt);
      gForce = Number(Math.max(0.12, 0.32 * (1 - halfFrac * 0.65)).toFixed(2));
    }

    let finished = false;
    let finalTrapSpeed = p.trapSpeedMph;
    if (distanceMode === 'sprint060') {
      finished = speedMph >= 60;
      finalTrapSpeed = 60;
    } else if (distanceMode === 'half') {
      finished = dist >= 2640 || t >= p.halfMileEt;
      finalTrapSpeed = p.halfMileSpeedMph;
    } else if (distanceMode === 'eighth') {
      finished = dist >= 660;
      finalTrapSpeed = p.eighthSpeedEst;
    } else {
      finished = dist >= targetDistanceFeet;
    }

    if (finished) {
      dist = targetDistanceFeet;
      speedMph = finalTrapSpeed;
      gForce = 0;
    }

    const clampedDist = Math.min(targetDistanceFeet, dist);
    const progressPct = distanceMode === 'sprint060'
      ? Math.min(100, (speedMph / 60) * 100)
      : Math.min(100, (clampedDist / targetDistanceFeet) * 100);

    return {
      distance: clampedDist,
      speed: Math.round(speedMph),
      g: gForce,
      finished,
      progressPct
    };
  };

  // Start Race Sequence (Tree countdown)
  const handleStartRace = () => {
    if (validCars.length === 0) return;

    // Reset previous
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    countdownTimerRef.current.forEach(t => clearTimeout(t));
    countdownTimerRef.current = [];

    const freshTelemetry = initializeTelemetry();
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
      launchAnimation(freshTelemetry);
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
  const launchAnimation = (initialSnapshot: Record<string, RaceTelemetry>) => {
    setRaceStatus('racing');
    startTimeRef.current = performance.now();

    let firstFinisher: string | null = null;
    let localTelemetry: Record<string, RaceTelemetry> = { ...initialSnapshot };

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const realElapsed = (timestamp - startTimeRef.current) / 1000;
      const simElapsed = realElapsed * playbackSpeed;

      setElapsedRaceTime(simElapsed);

      let allFinished = true;
      const nextTelemetry = { ...localTelemetry };

      validCars.forEach(car => {
        const prevCar = nextTelemetry[car.id];
        if (!prevCar) return;
        // Individual reaction time offset (roll race uses tight rolling honk hit sync)
        const carRt = prevCar.reactionTime || 0.18;
        const carEffectiveTime = Math.max(0, simElapsed - carRt);

        const progress = getCarProgressAtTime(car.id, carEffectiveTime);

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
            <span>
              {distanceMode === 'circuit'
                ? 'Multi-Circuit Track Attack Simulator'
                : distanceMode === 'roll60130'
                ? isMetric
                  ? '97–209 km/h (60–130 mph) Roll Race'
                  : '60–130 MPH Head-To-Head Roll Race'
                : distanceMode === 'half'
                ? 'Standing 1/2-Mile Airstrip Pull'
                : distanceMode === 'eighth'
                ? '1/8-Mile Launch & Dig Battle'
                : distanceMode === 'sprint060'
                ? '0–60 MPH Launch Sprint'
                : 'Quarter-Mile Head-To-Head Drag Race'}
            </span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {distanceMode === 'circuit'
              ? 'Simulate sector-by-sector hot laps across Nürburgring, Laguna Seca, Spa, and Tsukuba with live weather traction and tire compound physics.'
              : distanceMode === 'roll60130'
              ? 'Pure highway pull from a 60 mph (97 km/h) roll — removes AWD launch traction advantage to test top-end power-to-weight and aero drag.'
              : distanceMode === 'half'
              ? 'Full 2,640 ft (805 m) airstrip run testing sustained top-end pull, high-speed aerodynamic drag, and terminal velocity.'
              : 'Real dynamic launch modeling: AWD dig traction, flat-out horsepower curve, power-to-weight trap speed, and official NHRA timeslips.'}
          </p>
        </div>

        {/* Distance Selector Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap p-1 bg-zinc-800/80 rounded-xl border border-white/10 text-xs font-semibold">
            <button
              id="drag-mode-quarter"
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
              1/4 Mile
            </button>
            <button
              id="drag-mode-half"
              onClick={() => {
                handleResetRace();
                setDistanceMode('half');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                distanceMode === 'half'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              1/2 Mile
            </button>
            <button
              id="drag-mode-roll60130"
              onClick={() => {
                handleResetRace();
                setDistanceMode('roll60130');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                distanceMode === 'roll60130'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {isMetric ? '97–209 Roll' : '60–130 Roll'}
            </button>
            <button
              id="drag-mode-eighth"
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
              1/8 Mile
            </button>
            <button
              id="drag-mode-sprint060"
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
              0–60
            </button>
            <button
              id="drag-mode-circuit"
              onClick={() => {
                handleResetRace();
                setDistanceMode('circuit');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                distanceMode === 'circuit'
                  ? 'bg-linear-to-r from-red-600 to-amber-500 text-white shadow-xs font-bold'
                  : 'text-amber-300/90 hover:text-white'
              }`}
            >
              <Flag className="w-3 h-3" />
              <span>Circuit Attack</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Arena: Either Multi-Circuit Track Simulator or Straight-Line Dragstrip */}
      {distanceMode === 'circuit' ? (
        <CircuitTrackSimulator cars={validCars} unitSystem={unitSystem} />
      ) : (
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

          {/* Distance / Speed Markers at Top of Strip */}
          {distanceMode === 'roll60130' ? (
            <div className="relative h-6 border-b border-zinc-700 mb-4 flex items-center justify-between text-[10px] font-mono font-bold text-zinc-500 uppercase px-2">
              <span className="text-cyan-400">{isMetric ? 'ROLL HIT (97 KM/H)' : 'ROLL HIT (60 MPH)'}</span>
              <span className="hidden sm:inline text-zinc-400">{isMetric ? '129 km/h' : '80 mph'}</span>
              <span className="text-zinc-300">{isMetric ? '161 km/h (100 mph)' : '100 mph'}</span>
              <span className="hidden md:inline text-zinc-400">{isMetric ? '185 km/h' : '115 mph'}</span>
              <span className="text-red-400 font-black">{isMetric ? 'FINISH (209 KM/H)' : 'FINISH (130 MPH)'}</span>
            </div>
          ) : distanceMode === 'half' ? (
            <div className="relative h-6 border-b border-zinc-700 mb-4 flex items-center justify-between text-[10px] font-mono font-bold text-zinc-500 uppercase px-2">
              <span className="text-zinc-300">START (0 ft)</span>
              <span className="hidden sm:inline text-zinc-400">660 ft (1/8)</span>
              <span className="text-zinc-300">1,320 ft (1/4 Mile)</span>
              <span className="hidden md:inline text-zinc-400">2,000 ft</span>
              <span className="text-red-400 font-black">FINISH (2,640 ft / 1/2 Mile)</span>
            </div>
          ) : (
            <div className="relative h-6 border-b border-zinc-700 mb-4 flex items-center justify-between text-[10px] font-mono font-bold text-zinc-500 uppercase px-2">
              <span className="text-zinc-300">START (0 ft)</span>
              <span className="hidden sm:inline text-zinc-400">60 ft (Launch)</span>
              <span className="hidden md:inline text-zinc-400">330 ft</span>
              <span className="text-zinc-400">660 ft (1/8 Mile)</span>
              <span className="hidden md:inline text-zinc-400">1,000 ft</span>
              <span className="text-red-400 font-black">FINISH ({distanceLabel})</span>
            </div>
          )}

          {/* Individual Racing Lanes */}
          <div className="space-y-4 relative">
            {validCars.map((car, idx) => {
              const carTelem = telemetry[car.id] || {
                currentDistance: 0,
                currentSpeed: distanceMode === 'roll60130' ? 60 : 0,
                currentG: 0,
                finished: false
              };
              const isWinner = winnerId === car.id;
              const percentDistance = distanceMode === 'roll60130'
                ? Math.min(100, Math.max(0, ((carTelem.currentSpeed - 60) / 70) * 100))
                : distanceMode === 'sprint060'
                ? Math.min(100, Math.max(0, (carTelem.currentSpeed / 60) * 100))
                : Math.min(100, (carTelem.currentDistance / targetDistanceFeet) * 100);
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
                {distanceMode === 'roll60130'
                  ? 'Official GPS Roll-Race Telemetry Slips (60–130 MPH)'
                  : distanceMode === 'half'
                  ? 'Official Standing 1/2-Mile Airstrip Timeslips'
                  : 'Official NHRA-Standard Drag Timeslip Slips'}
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
                      {distanceMode === 'roll60130'
                        ? 'APEX GPS DRAGY ROLL TIMING'
                        : distanceMode === 'half'
                        ? 'APEX AIRSTRIP 1/2-MILE'
                        : 'APEX NATIONAL SPEEDWAY'}
                    </span>
                    <span className="text-[10px] text-zinc-500 block">LANE {idx + 1} • {car.make} {car.model}</span>
                    <span className="text-[9px] text-zinc-400 block">{car.year} • {car.trim}</span>
                  </div>

                  {/* Timeslip Breakdown Table */}
                  {distanceMode === 'roll60130' ? (
                    <div className="space-y-1 text-zinc-700 dark:text-zinc-300 text-[11px]">
                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">ROLL HIT:</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {isMetric ? '97 km/h' : '60 mph'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">{isMetric ? '97–161 KM/H:' : '60–100 MPH:'}</span>
                        <span className="font-bold">{t?.roll60100Time?.toFixed(2)}s</span>
                      </div>

                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">{isMetric ? '161–209 KM/H:' : '100–130 MPH:'}</span>
                        <span className="font-bold">{t?.roll100130Time?.toFixed(2)}s</span>
                      </div>

                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">PULL DIST:</span>
                        <span>
                          {isMetric
                            ? `${Math.round((t?.rollPullDistanceFt || 0) * 0.3048)} m`
                            : `${t?.rollPullDistanceFt || 0} ft`}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">POWER/WT:</span>
                        <span>{(car.weight / Math.max(1, car.hp)).toFixed(1)} lbs/HP</span>
                      </div>

                      <div className="flex justify-between items-center py-1 bg-red-50 dark:bg-red-950/40 px-1.5 rounded border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300 font-bold mt-1">
                        <span>{isMetric ? '97–209 ET:' : '60–130 ET:'}</span>
                        <span className="text-sm font-black">{t?.roll60130Time?.toFixed(2)}s</span>
                      </div>

                      <div className="flex justify-between items-center py-1 bg-zinc-100 dark:bg-zinc-800 px-1.5 rounded text-zinc-900 dark:text-white font-bold">
                        <span className="text-zinc-500">TARGET SPEED:</span>
                        <span>{isMetric ? '209 km/h' : '130 mph'}</span>
                      </div>
                    </div>
                  ) : (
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
                        <span className="text-zinc-500">1/8 ET:</span>
                        <span className="font-bold">{t?.eighthMileTime}s</span>
                      </div>

                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">1/8 SPEED:</span>
                        <span>{isMetric ? `${Math.round((t?.eighthMileSpeed || 0) * 1.60934)} km/h` : `${t?.eighthMileSpeed} mph`}</span>
                      </div>

                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">1/4 ET:</span>
                        <span className="font-bold">{t?.quarterMileTime}s</span>
                      </div>

                      <div className="flex justify-between items-center py-0.5 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <span className="text-zinc-500">1/4 SPEED:</span>
                        <span>{isMetric ? `${Math.round((t?.trapSpeed || 0) * 1.60934)} km/h` : `${t?.trapSpeed} mph`}</span>
                      </div>

                      {distanceMode === 'half' ? (
                        <>
                          <div className="flex justify-between items-center py-1 bg-red-50 dark:bg-red-950/40 px-1.5 rounded border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300 font-bold mt-1">
                            <span>1/2 MILE ET:</span>
                            <span className="text-sm font-black">{t?.halfMileTime?.toFixed(2)}s</span>
                          </div>
                          <div className="flex justify-between items-center py-1 bg-zinc-100 dark:bg-zinc-800 px-1.5 rounded text-zinc-900 dark:text-white font-bold">
                            <span className="text-zinc-500">1/2 TRAP:</span>
                            <span>{isMetric ? `${Math.round((t?.halfMileSpeed || 0) * 1.60934)} km/h` : `${t?.halfMileSpeed} mph`}</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between items-center py-1 bg-red-50 dark:bg-red-950/40 px-1.5 rounded border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300 font-bold mt-1">
                            <span>1/4 ET:</span>
                            <span className="text-sm font-black">{t?.quarterMileTime}s</span>
                          </div>
                          <div className="flex justify-between items-center py-1 bg-zinc-100 dark:bg-zinc-800 px-1.5 rounded text-zinc-900 dark:text-white font-bold">
                            <span className="text-zinc-500">1/4 SPEED:</span>
                            <span>{isMetric ? `${Math.round((t?.trapSpeed || 0) * 1.60934)} km/h` : `${t?.trapSpeed} mph`}</span>
                          </div>
                        </>
                      )}
                    </div>
                  )}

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
      )}
    </div>
  );
};

import { Car } from '../types';

export type CircuitId = 'nurburgring' | 'laguna-seca' | 'spa' | 'tsukuba';
export type WeatherCondition = 'dry' | 'damp' | 'wet';
export type TireCompound = 'street' | 'semislick' | 'slick';

export interface CircuitDefinition {
  id: CircuitId;
  name: string;
  shortName: string;
  country: string;
  lengthMiles: number;
  lengthKm: number;
  turns: number;
  elevationFt: number;
  character: string;
  sectorNames: [string, string, string];
  /** Relative split of total lap time per sector (sums to 1) */
  sectorRatios: [number, number, number];
  /** Physics weights: straight-line power, high-speed aero, tight mechanical/braking */
  weights: {
    power: number;
    aero: number;
    agility: number;
  };
  /** Multiplier relative to Nürburgring Nordschleife lap time */
  ringRatio: number;
  /** Closed SVG circuit outline in 0 0 420 190 viewBox */
  svgPath: string;
  /** Sector boundary progress ratios along path (0..1) */
  sectorMarkers: [number, number];
}

export const CIRCUITS: CircuitDefinition[] = [
  {
    id: 'nurburgring',
    name: 'Nürburgring Nordschleife',
    shortName: 'Nürburgring',
    country: 'Germany',
    lengthMiles: 12.94,
    lengthKm: 20.83,
    turns: 73,
    elevationFt: 984,
    character: 'High-speed aero, sustained power & chassis composure',
    sectorNames: ['Flugplatz & Fuchsröhre', 'Karussell & Hohe Acht', 'Döttinger Höhe'],
    sectorRatios: [0.34, 0.37, 0.29],
    weights: { power: 0.4, aero: 0.35, agility: 0.25 },
    ringRatio: 1.0,
    svgPath:
      'M 58 148 C 42 128, 34 92, 54 64 C 74 36, 128 24, 178 36 C 218 46, 232 28, 276 28 C 324 28, 368 48, 378 82 C 386 112, 356 142, 316 148 C 282 154, 256 130, 224 138 C 194 146, 174 166, 134 164 C 98 162, 72 164, 58 148 Z',
    sectorMarkers: [0.34, 0.71]
  },
  {
    id: 'laguna-seca',
    name: 'Laguna Seca Raceway',
    shortName: 'Laguna Seca',
    country: 'USA',
    lengthMiles: 2.24,
    lengthKm: 3.6,
    turns: 11,
    elevationFt: 180,
    character: 'Heavy braking zones, Corkscrew drop & mechanical grip',
    sectorNames: ['Andretti Hairpin', 'Rahal & Corkscrew', 'Rainey Curve & Final'],
    sectorRatios: [0.33, 0.35, 0.32],
    weights: { power: 0.28, aero: 0.27, agility: 0.45 },
    ringRatio: 0.209,
    svgPath:
      'M 86 154 L 228 154 C 254 154, 266 136, 252 120 C 238 106, 262 88, 294 94 C 334 102, 368 84, 362 56 C 356 30, 312 24, 276 38 C 244 50, 224 34, 192 42 C 154 52, 136 86, 102 92 C 62 98, 46 154, 86 154 Z',
    sectorMarkers: [0.33, 0.68]
  },
  {
    id: 'spa',
    name: 'Circuit de Spa-Francorchamps',
    shortName: 'Spa-Francorchamps',
    country: 'Belgium',
    lengthMiles: 4.35,
    lengthKm: 7.0,
    turns: 19,
    elevationFt: 335,
    character: 'Flat-out Kemmel power & high-G Pouhon aero sweepers',
    sectorNames: ['Eau Rouge & Kemmel', 'Pouhon & Stavelot', 'Blanchimont & Bus Stop'],
    sectorRatios: [0.31, 0.41, 0.28],
    weights: { power: 0.46, aero: 0.36, agility: 0.18 },
    ringRatio: 0.334,
    svgPath:
      'M 64 152 L 106 110 C 122 92, 146 88, 178 72 L 268 34 C 306 20, 358 32, 366 64 C 374 96, 336 112, 312 106 C 284 98, 268 128, 294 146 C 318 162, 264 170, 212 158 C 164 146, 126 164, 84 164 C 66 164, 54 160, 64 152 Z',
    sectorMarkers: [0.31, 0.72]
  },
  {
    id: 'tsukuba',
    name: 'Tsukuba Circuit TC2000',
    shortName: 'Tsukuba TC2000',
    country: 'Japan',
    lengthMiles: 1.27,
    lengthKm: 2.04,
    turns: 8,
    elevationFt: 16,
    character: 'Tight hairpins, curb attack & featherweight agility',
    sectorNames: ['First Hairpin', 'Dunlop & Mid-Hairpin', 'Back Straight & Final'],
    sectorRatios: [0.31, 0.36, 0.33],
    weights: { power: 0.25, aero: 0.18, agility: 0.57 },
    ringRatio: 0.141,
    svgPath:
      'M 72 134 L 246 134 C 288 134, 304 106, 272 94 C 244 84, 218 104, 186 98 C 154 92, 152 60, 192 52 L 322 44 C 364 42, 376 86, 354 120 C 334 150, 286 162, 232 162 L 88 162 C 50 162, 42 134, 72 134 Z',
    sectorMarkers: [0.31, 0.67]
  }
];

export interface WeatherOption {
  id: WeatherCondition;
  label: string;
  trackTemp: string;
  gripFactor: number;
  description: string;
}

export const WEATHER_OPTIONS: WeatherOption[] = [
  {
    id: 'dry',
    label: 'Dry Track',
    trackTemp: '26°C Dry',
    gripFactor: 1.0,
    description: 'Peak rubbered-in racing line & maximum lateral grip'
  },
  {
    id: 'damp',
    label: 'Damp Surface',
    trackTemp: '16°C Damp',
    gripFactor: 1.062,
    description: 'Greasy apexes; AWD and aero balance shine'
  },
  {
    id: 'wet',
    label: 'Heavy Wet',
    trackTemp: '12°C Wet',
    gripFactor: 1.145,
    description: 'Standing water; strong AWD advantage, slicks penalized'
  }
];

export interface TireOption {
  id: TireCompound;
  label: string;
  shortLabel: string;
  treadwear: string;
  dryMultiplier: number;
  dampMultiplier: number;
  wetMultiplier: number;
  cornerGMultiplier: number;
  description: string;
}

export const TIRE_OPTIONS: TireOption[] = [
  {
    id: 'street',
    label: 'Street UHP',
    shortLabel: 'Street 300TW',
    treadwear: '300TW',
    dryMultiplier: 1.028,
    dampMultiplier: 1.0,
    wetMultiplier: 0.965,
    cornerGMultiplier: 0.94,
    description: 'Michelin PS4S class — best water evacuation in rain'
  },
  {
    id: 'semislick',
    label: 'Track Semi-Slick',
    shortLabel: 'Cup 2 R / 100TW',
    treadwear: '100TW',
    dryMultiplier: 0.985,
    dampMultiplier: 1.025,
    wetMultiplier: 1.06,
    cornerGMultiplier: 1.05,
    description: 'OEM track-day benchmark — razor dry turn-in'
  },
  {
    id: 'slick',
    label: 'Full Racing Slick',
    shortLabel: 'GT3 Slick 0TW',
    treadwear: '0TW',
    dryMultiplier: 0.944,
    dampMultiplier: 1.095,
    wetMultiplier: 1.24,
    cornerGMultiplier: 1.18,
    description: 'Maximum dry cornering G — hydroplanes in heavy rain'
  }
];

export interface CircuitCarResult {
  car: Car;
  totalLapSec: number;
  formattedLap: string;
  sectorTimes: [number, number, number];
  avgSpeedMph: number;
  topSpeedMph: number;
  peakCornerG: number;
  conditionNote: string;
  deltaFromLeader: number;
}

export function formatCircuitLapTime(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '--:--.--';
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec - mins * 60;
  const secStr = secs.toFixed(2).padStart(5, '0');
  return `${mins}:${secStr}`;
}

export function formatSectorTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '--.--s';
  return `${sec.toFixed(2)}s`;
}

/**
 * Estimates baseline Nürburgring Nordschleife lap time in seconds if a car doesn't carry one.
 */
function getBaseRingSeconds(car: Car): number {
  if (car.lapTimeSeconds && car.lapTimeSeconds >= 360 && car.lapTimeSeconds <= 620) {
    return car.lapTimeSeconds;
  }
  const pw = car.hp / Math.max(1800, car.weight); // HP per lb
  const aeroBonus = Math.min(24, ((car.downforce || 150) / 100) * 1.15);
  const brakeBonus = Math.max(-8, Math.min(12, (112 - (car.brakingDistance600 || 108)) * 0.45));
  const awdBonus = car.drivetrain === 'AWD' ? 3.5 : 0;
  const estimated = 515 - pw * 295 - aeroBonus - brakeBonus - awdBonus;
  return Math.max(398, Math.min(540, estimated));
}

export function simulateCircuitStandings(
  cars: Car[],
  circuitId: CircuitId,
  weather: WeatherCondition,
  tire: TireCompound
): CircuitCarResult[] {
  const circuit = CIRCUITS.find((c) => c.id === circuitId) || CIRCUITS[0];
  const weatherOpt = WEATHER_OPTIONS.find((w) => w.id === weather) || WEATHER_OPTIONS[0];
  const tireOpt = TIRE_OPTIONS.find((t) => t.id === tire) || TIRE_OPTIONS[1];

  const rawResults: CircuitCarResult[] = cars.map((car) => {
    const baseRing = getBaseRingSeconds(car);
    const pwRatio = car.hp / Math.max(1800, car.weight); // typical 0.12 - 0.35
    const downforceLbs = car.downforce || 160;
    const brakingFt = car.brakingDistance600 || 105;

    // Characteristic bonuses relative to a 0.19 HP/lb, 350 lb downforce, 3450 lb sports car
    const powerScore = (pwRatio - 0.19) * 0.22 + (car.maxSpeed - 185) * 0.00055;
    const aeroScore = ((downforceLbs - 350) / 1400) * 0.055;
    const agilityScore =
      ((3450 - car.weight) / 1500) * 0.042 + ((105 - brakingFt) / 28) * 0.028;

    // Track-weighted differential relative to Nürburgring baseline
    const ringPower = circuit.weights.power - 0.4;
    const ringAero = circuit.weights.aero - 0.35;
    const ringAgility = circuit.weights.agility - 0.25;

    const trackSpecificAdjust =
      1 - (ringPower * powerScore * 1.45 + ringAero * aeroScore * 1.6 + ringAgility * agilityScore * 1.75);

    // Tire compound factor under selected weather
    const tireFactor =
      weather === 'dry'
        ? tireOpt.dryMultiplier
        : weather === 'damp'
        ? tireOpt.dampMultiplier
        : tireOpt.wetMultiplier;

    // Drivetrain + power weather traction interaction
    let drivetrainWeatherFactor = 1.0;
    let conditionNote = 'Balanced chassis & traction window';
    if (weather === 'wet') {
      if (car.drivetrain === 'AWD') {
        drivetrainWeatherFactor = 0.962;
        conditionNote = 'AWD corner-exit traction advantage in rain';
      } else if (car.drivetrain === 'FWD') {
        drivetrainWeatherFactor = 0.992;
        conditionNote = 'Predictable FWD wet turn-in stability';
      } else {
        const highPowerPenalty = Math.min(0.038, Math.max(0, (car.hp - 500) / 16000));
        drivetrainWeatherFactor = 1.018 + highPowerPenalty;
        conditionNote =
          car.hp >= 650
            ? 'RWD throttle modulation needed on wet exits'
            : 'RWD rear traction limit in heavy rain';
      }
      if (tire === 'slick') {
        conditionNote = 'Slicks aquaplaning — severe wet grip loss';
      }
    } else if (weather === 'damp') {
      if (car.drivetrain === 'AWD') {
        drivetrainWeatherFactor = 0.982;
        conditionNote = 'AWD pulls cleanly off damp curbs';
      } else if (car.drivetrain === 'RWD' && car.hp > 650) {
        drivetrainWeatherFactor = 1.012;
        conditionNote = 'Careful throttle required over damp kerbs';
      } else {
        conditionNote = 'Strong mid-corner balance on drying line';
      }
    } else {
      if (downforceLbs >= 750 && circuit.weights.aero >= 0.3) {
        conditionNote = 'High-downforce aero dominates fast sweepers';
      } else if (car.weight <= 3150 && circuit.weights.agility >= 0.4) {
        conditionNote = 'Lightweight chassis attacks tight hairpins';
      } else if (car.hp >= 750 && circuit.weights.power >= 0.4) {
        conditionNote = 'Blistering straight-line pull on long straights';
      } else if (tire === 'slick') {
        conditionNote = 'Full slicks unlock peak apex cornering G';
      }
    }

    const rawLap =
      baseRing *
      circuit.ringRatio *
      Math.max(0.92, Math.min(1.08, trackSpecificAdjust)) *
      weatherOpt.gripFactor *
      tireFactor *
      drivetrainWeatherFactor;

    const totalLapSec = Math.round(rawLap * 100) / 100;

    // Distribute slight physics variance across the 3 sectors
    const s1Bias = 1 - powerScore * 0.035;
    const s2Bias = 1 - (agilityScore + aeroScore) * 0.04;
    const s3Bias = 1 - (powerScore * 0.025 + aeroScore * 0.02);
    const r0 = circuit.sectorRatios[0] * s1Bias;
    const r1 = circuit.sectorRatios[1] * s2Bias;
    const r2 = circuit.sectorRatios[2] * s3Bias;
    const rSum = r0 + r1 + r2;

    const s1 = Math.round(((totalLapSec * r0) / rSum) * 100) / 100;
    const s2 = Math.round(((totalLapSec * r1) / rSum) * 100) / 100;
    const s3 = Math.round((totalLapSec - s1 - s2) * 100) / 100;

    const avgSpeedMph = Math.round((circuit.lengthMiles / (totalLapSec / 3600)) * 10) / 10;

    // Track straight-line speed ceiling
    const straightCap =
      circuitId === 'nurburgring'
        ? 0.94
        : circuitId === 'spa'
        ? 0.9
        : circuitId === 'laguna-seca'
        ? 0.74
        : 0.66;
    const wetSpeedCut = weather === 'wet' ? 0.91 : weather === 'damp' ? 0.96 : 1.0;
    const topSpeedMph = Math.round(Math.min(car.maxSpeed, car.maxSpeed * straightCap + pwRatio * 38) * wetSpeedCut);

    // Peak sustained cornering G-force
    const baseG =
      1.04 +
      Math.min(0.32, (downforceLbs / 1800) * 0.28) +
      Math.max(-0.08, ((3500 - car.weight) / 1400) * 0.11);
    const weatherG = weather === 'dry' ? 1.0 : weather === 'damp' ? 0.87 : 0.72;
    const tireWetPenalty = weather === 'wet' && tire === 'slick' ? 0.68 : 1.0;
    const peakCornerG =
      Math.round(Math.max(0.62, Math.min(2.15, baseG * tireOpt.cornerGMultiplier * weatherG * tireWetPenalty)) * 100) /
      100;

    return {
      car,
      totalLapSec,
      formattedLap: formatCircuitLapTime(totalLapSec),
      sectorTimes: [s1, s2, s3],
      avgSpeedMph,
      topSpeedMph,
      peakCornerG,
      conditionNote,
      deltaFromLeader: 0
    };
  });

  rawResults.sort((a, b) => a.totalLapSec - b.totalLapSec);
  const fastest = rawResults[0]?.totalLapSec || 0;
  return rawResults.map((r) => ({
    ...r,
    deltaFromLeader: Math.round((r.totalLapSec - fastest) * 100) / 100
  }));
}

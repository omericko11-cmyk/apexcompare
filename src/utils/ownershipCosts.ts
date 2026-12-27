import { Car } from '../types';

export type MaintenanceTier = 'Accessible' | 'Performance' | 'Exotic' | 'Hypercar';

export interface OwnershipCostBreakdown {
  carId: string;
  costPerHp: number;
  annualRoutineService: number;
  annualTiresAndBrakes: number;
  annualRepairReserve: number;
  yearlyMaintenanceTotal: number;
  trackDayTireWear: number;
  trackDayBrakesWear: number;
  trackDayFuelAndPrep: number;
  singleTrackDayCost: number;
  annualTrackDaysTotal: number;
  totalAnnualRunningCost: number;
  fiveYearMaintenance: number;
  maintenanceTier: MaintenanceTier;
  powertrainType: 'EV' | 'Hybrid' | 'ICE';
}

const HYPERCAR_MAKES = new Set([
  'bugatti',
  'koenigsegg',
  'pagani',
  'rimac',
  'hennessey',
  'ssc',
  'gordon murray'
]);

const EXOTIC_MAKES = new Set([
  'ferrari',
  'lamborghini',
  'mclaren',
  'aston martin',
  'maserati',
  'bentley',
  'rolls-royce',
  'lotus'
]);

const PREMIUM_PERF_MAKES = new Set([
  'porsche',
  'bmw',
  'mercedes-benz',
  'mercedes-amg',
  'audi',
  'jaguar',
  'alfa romeo',
  'lexus',
  'acura',
  'cadillac'
]);

export function calculateOwnershipCosts(
  car: Car,
  trackDaysPerYear = 0
): OwnershipCostBreakdown {
  const makeLower = (car.make || '').toLowerCase();
  const modelLower = (car.model || '').toLowerCase();
  const engineLower = (car.engine || '').toLowerCase();
  const category = car.category;
  const price = Math.max(15000, car.price || 50000);
  const hp = Math.max(100, car.hp || 300);
  const weight = Math.max(2000, car.weight || 3400);
  const year = car.year || 2024;

  const isEv =
    category === 'Electric/EV' ||
    engineLower.includes('electric') ||
    engineLower.includes('tri-motor') ||
    engineLower.includes('dual-motor') ||
    engineLower.includes('quad-motor') ||
    engineLower.includes('kwh');

  const isHybrid =
    !isEv &&
    (engineLower.includes('hybrid') ||
      engineLower.includes('e-ray') ||
      engineLower.includes('hy-kers') ||
      engineLower.includes('ipas') ||
      engineLower.includes('e-motor'));

  const powertrainType: 'EV' | 'Hybrid' | 'ICE' = isEv
    ? 'EV'
    : isHybrid
    ? 'Hybrid'
    : 'ICE';

  const isHypercar =
    category === 'Hypercar' ||
    HYPERCAR_MAKES.has(makeLower) ||
    price >= 950000;

  const isExotic =
    !isHypercar &&
    (EXOTIC_MAKES.has(makeLower) ||
      (category === 'Supercar' && price >= 220000) ||
      (makeLower === 'porsche' &&
        (modelLower.includes('gt3') ||
          modelLower.includes('gt2') ||
          modelLower.includes('gt4 rs') ||
          modelLower.includes('carrera gt') ||
          modelLower.includes('918'))));

  const isPremiumPerf =
    !isHypercar &&
    !isExotic &&
    (PREMIUM_PERF_MAKES.has(makeLower) ||
      category === 'Supercar' ||
      category === 'Track Special' ||
      price >= 85000);

  const maintenanceTier: MaintenanceTier = isHypercar
    ? 'Hypercar'
    : isExotic
    ? 'Exotic'
    : isPremiumPerf
    ? 'Performance'
    : 'Accessible';

  // Brand & tier multiplier for shop labor rates ($140/hr mainstream -> $450+/hr hypercar)
  const tierFactor = isHypercar
    ? 4.4
    : isExotic
    ? 2.25
    : isPremiumPerf
    ? 1.35
    : 0.85;

  // Engine cylinder / forced-induction complexity
  const isV12OrW16 =
    engineLower.includes('v12') ||
    engineLower.includes('w16') ||
    engineLower.includes('v10');
  const isForcedInduction =
    engineLower.includes('turbo') ||
    engineLower.includes('supercharged') ||
    engineLower.includes('twin-turbo');

  // 1. Annual Routine Scheduled Service (oil/fluids, filters, plugs, inspections)
  let baseRoutine = 650;
  if (isHypercar) baseRoutine = 9500;
  else if (isExotic) baseRoutine = 3100;
  else if (isPremiumPerf) baseRoutine = 1350;
  else baseRoutine = 620;

  if (isV12OrW16) baseRoutine *= 1.38;
  else if (isForcedInduction && !isEv) baseRoutine *= 1.12;
  if (isHybrid) baseRoutine *= 1.15;
  if (isEv) baseRoutine *= 0.42; // No engine oil, spark plugs, belts, exhaust

  // Special extreme hypercar service realities (Bugatti, Pagani, Koenigsegg)
  if (makeLower === 'bugatti') baseRoutine = Math.max(baseRoutine, 21000);
  else if (makeLower === 'pagani' || makeLower === 'koenigsegg') {
    baseRoutine = Math.max(baseRoutine, 14500);
  }

  const annualRoutineService = Math.round(baseRoutine / 25) * 25;

  // 2. Annual Street Tires & Brakes Wear (assuming ~5,000-7,500 performance miles/yr)
  const tireCostSet = isHypercar
    ? makeLower === 'bugatti'
      ? 36000
      : 6800
    : isExotic
    ? 2900
    : isPremiumPerf
    ? 1950
    : 1250;
  const weightWearFactor = 0.8 + Math.max(0, weight - 2800) / 3800;
  const hpWearFactor = 0.85 + Math.min(1.4, hp / 900);
  const evTirePenalty = isEv ? 1.18 : 1.0; // Instant torque + battery mass
  const annualTires = (tireCostSet / 2.6) * Math.min(1.85, (weightWearFactor + hpWearFactor) / 2) * evTirePenalty;

  const hasCarbonCeramic =
    isHypercar ||
    isExotic ||
    modelLower.includes('gt3') ||
    modelLower.includes('z06') ||
    modelLower.includes('zr1') ||
    modelLower.includes('blackwing') ||
    price >= 190000;

  // Carbon-ceramic rotors last long on street but pad/fluid work is pricier; EVs use regen
  const annualStreetBrakes = isEv
    ? 210 * Math.min(2.2, tierFactor)
    : (hasCarbonCeramic ? 680 : 420) * Math.min(2.8, tierFactor);

  const annualTiresAndBrakes = Math.round((annualTires + annualStreetBrakes) / 25) * 25;

  // 3. Unscheduled Repair & Aging/Complexity Reserve (annualized)
  const ageYears = Math.max(0, 2026 - year);
  const ageMultiplier = ageYears <= 3 ? 0.65 : ageYears <= 8 ? 1.15 : 1.55;
  let baseReserve = price * (isHypercar ? 0.0085 : isExotic ? 0.011 : isPremiumPerf ? 0.0125 : 0.011);
  // Clamp reserve so ultra-high collector appreciation doesn't explode beyond realistic maintenance
  if (isHypercar) baseReserve = Math.min(baseReserve, 22000);
  else if (isExotic) baseReserve = Math.min(baseReserve, 6800);
  else if (isPremiumPerf) baseReserve = Math.min(baseReserve, 2900);
  else baseReserve = Math.min(baseReserve, 1400);

  if (isEv) baseReserve *= 0.72;
  if (isHybrid) baseReserve *= 1.18;
  if (car.badge?.toLowerCase().includes('tuned')) baseReserve *= 1.25; // Tuned builds need extra upkeep margin

  const annualRepairReserve = Math.round((Math.max(250, baseReserve * ageMultiplier)) / 25) * 25;

  const yearlyMaintenanceTotal =
    annualRoutineService + annualTiresAndBrakes + annualRepairReserve;

  // 4. Single Track-Day Running Cost (HPDE / Circuit consumables per event)
  // Track tires typically last 3.5-6 track days depending on weight & HP
  const trackTireSet = isHypercar ? 4200 : isExotic ? 2650 : isPremiumPerf ? 1850 : 1200;
  const trackTireDaysLife = Math.max(2.2, 6.2 - (weight / 1800) - (hp / 750));
  const trackDayTireWear = Math.round((trackTireSet / trackTireDaysLife) / 10) * 10;

  // Track brake pads, rotors & racing fluid per day
  const trackBrakeBase = hasCarbonCeramic ? 560 : 280;
  const trackDayBrakesWear =
    Math.round((trackBrakeBase * (weight / 3350) * (isEv ? 1.12 : 1.0)) / 10) * 10;

  // Track fuel / charging + track entry / tech inspection / oil change fraction
  const trackFuelOrCharge = isEv ? 65 : Math.round(95 + (hp / 650) * 140);
  const trackEntryAndFluid = isHypercar ? 750 : isExotic ? 450 : 320;
  const trackDayFuelAndPrep = Math.round((trackFuelOrCharge + trackEntryAndFluid) / 10) * 10;

  const singleTrackDayCost =
    trackDayTireWear + trackDayBrakesWear + trackDayFuelAndPrep;

  const clampedTrackDays = Math.max(0, Math.min(20, Math.round(trackDaysPerYear)));
  const annualTrackDaysTotal = singleTrackDayCost * clampedTrackDays;
  const totalAnnualRunningCost = yearlyMaintenanceTotal + annualTrackDaysTotal;
  const fiveYearMaintenance = totalAnnualRunningCost * 5;

  const costPerHp = Math.round(price / hp);

  return {
    carId: car.id,
    costPerHp,
    annualRoutineService,
    annualTiresAndBrakes,
    annualRepairReserve,
    yearlyMaintenanceTotal,
    trackDayTireWear,
    trackDayBrakesWear,
    trackDayFuelAndPrep,
    singleTrackDayCost,
    annualTrackDaysTotal,
    totalAnnualRunningCost,
    fiveYearMaintenance,
    maintenanceTier,
    powertrainType
  };
}

export function getOwnershipWinners(cars: Car[], trackDaysPerYear = 0) {
  if (cars.length === 0) {
    return {
      bestCostPerHpId: null as string | null,
      lowestYearlyMaintenanceId: null as string | null,
      lowestTrackDayCostId: null as string | null
    };
  }

  const breakdowns = cars.map((c) => calculateOwnershipCosts(c, trackDaysPerYear));
  const bestCostPerHp = breakdowns.reduce((min, cur) =>
    cur.costPerHp < min.costPerHp ? cur : min
  );
  const lowestYearlyMaintenance = breakdowns.reduce((min, cur) =>
    cur.yearlyMaintenanceTotal < min.yearlyMaintenanceTotal ? cur : min
  );
  const lowestTrackDay = breakdowns.reduce((min, cur) =>
    cur.singleTrackDayCost < min.singleTrackDayCost ? cur : min
  );

  return {
    bestCostPerHpId: bestCostPerHp.carId,
    lowestYearlyMaintenanceId: lowestYearlyMaintenance.carId,
    lowestTrackDayCostId: lowestTrackDay.carId
  };
}

import { Car, CarPart, UnitSystem } from '../types';

export function calculatePowerToWeight(carOrHp: Car | number, weightOrSystem?: number | UnitSystem, system: UnitSystem = 'imperial') {
  let hp = 0;
  let weight = 0;
  let activeSystem = system;

  if (typeof carOrHp === 'number') {
    hp = carOrHp;
    weight = typeof weightOrSystem === 'number' ? weightOrSystem : 0;
    activeSystem = system;
  } else {
    hp = carOrHp.hp;
    weight = carOrHp.weight;
    activeSystem = (typeof weightOrSystem === 'string' ? weightOrSystem : 'imperial') as UnitSystem;
  }

  if (!weight || !hp || weight <= 0) return { hpPerTon: 0, lbPerHp: 0, hpPerKg: 0, unitLabel: '', weightPerHp: 0, weightUnitLabel: '', ratioRaw: 0 };
  
  const weightKg = weight * 0.453592;
  const weightMetricTons = weightKg / 1000;
  const weightUsTons = weight / 2000;

  const hpPerUsTon = Math.round((hp / weightUsTons) * 10) / 10;
  const hpPerMetricTon = Math.round((hp / weightMetricTons) * 10) / 10;
  const lbPerHp = Math.round((weight / hp) * 100) / 100;
  const kgPerHp = Math.round((weightKg / hp) * 100) / 100;

  return {
    hpPerTon: activeSystem === 'imperial' ? hpPerUsTon : hpPerMetricTon,
    unitLabel: activeSystem === 'imperial' ? 'HP / US ton' : 'HP / Metric tonne',
    weightPerHp: activeSystem === 'imperial' ? lbPerHp : kgPerHp,
    weightUnitLabel: activeSystem === 'imperial' ? 'lbs / HP' : 'kg / HP',
    ratioRaw: hp / weight
  };
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(price);
}

export const formatCurrency = formatPrice;

export function formatPower(hp: number, system: UnitSystem = 'imperial'): string {
  if (system === 'metric') {
    // 1 hp ~= 1.014 PS or 0.7457 kW
    return `${Math.round(hp * 1.014)} PS (${Math.round(hp * 0.7457)} kW)`;
  }
  return `${hp} HP`;
}

export function formatSpeed(mph: number, system: UnitSystem): { value: number; label: string } {
  if (system === 'metric') {
    return {
      value: Math.round(mph * 1.60934),
      label: 'km/h'
    };
  }
  return {
    value: mph,
    label: 'mph'
  };
}

export function formatTorque(lbFt: number, system: UnitSystem): { value: number; label: string } {
  if (system === 'metric') {
    return {
      value: Math.round(lbFt * 1.35582),
      label: 'Nm'
    };
  }
  return {
    value: lbFt,
    label: 'lb-ft'
  };
}

export function formatWeight(lbs: number, system: UnitSystem): { value: number; label: string } {
  if (system === 'metric') {
    return {
      value: Math.round(lbs * 0.453592),
      label: 'kg'
    };
  }
  return {
    value: lbs,
    label: 'lbs'
  };
}

export function formatBraking(feet: number, system: UnitSystem): { value: number; label: string } {
  if (system === 'metric') {
    return {
      value: Math.round(feet * 0.3048 * 10) / 10,
      label: 'm'
    };
  }
  return {
    value: feet,
    label: 'ft'
  };
}

export function formatDownforce(downforceLbs: number, system: UnitSystem, speedMph?: number): { value: number; label: string; subLabel: string } {
  if (system === 'metric') {
    const kg = Math.round(downforceLbs * 0.453592);
    const kmh = speedMph ? Math.round(speedMph * 1.60934) : null;
    return {
      value: kg,
      label: 'kg',
      subLabel: kmh ? `@ ${kmh} km/h` : ''
    };
  }
  return {
    value: downforceLbs,
    label: 'lbs',
    subLabel: speedMph ? `@ ${speedMph} mph` : ''
  };
}

export function formatLapTime(secondsOrStr: number | string): string {
  if (typeof secondsOrStr === 'string') return secondsOrStr;
  if (!secondsOrStr || secondsOrStr <= 0) return 'N/A';
  const minutes = Math.floor(secondsOrStr / 60);
  const remainderSeconds = (secondsOrStr % 60).toFixed(2);
  const formattedSeconds = parseFloat(remainderSeconds) < 10 ? `0${remainderSeconds}` : remainderSeconds;
  return `${minutes}:${formattedSeconds}`;
}

export interface MetricWinner {
  carId: string;
  value: number;
}

export function getCarWinners(cars: Car[]): Record<string, string | null> {
  const validCars = cars.filter(Boolean);
  if (validCars.length < 2) return {};

  const winners: Record<string, string | null> = {};

  // Best HP: highest
  const maxHp = Math.max(...validCars.map(c => c.hp));
  const hpWinners = validCars.filter(c => c.hp === maxHp);
  if (hpWinners.length === 1) winners.hp = hpWinners[0].id;

  // Best Torque: highest
  const maxTorque = Math.max(...validCars.map(c => c.torque));
  const torqueWinners = validCars.filter(c => c.torque === maxTorque);
  if (torqueWinners.length === 1) winners.torque = torqueWinners[0].id;

  // Max Speed: highest
  const maxSpeed = Math.max(...validCars.map(c => c.maxSpeed));
  const speedWinners = validCars.filter(c => c.maxSpeed === maxSpeed);
  if (speedWinners.length === 1) winners.maxSpeed = speedWinners[0].id;

  // Weight: lowest
  const minWeight = Math.min(...validCars.map(c => c.weight));
  const weightWinners = validCars.filter(c => c.weight === minWeight);
  if (weightWinners.length === 1) winners.weight = weightWinners[0].id;

  // Power to Weight: highest (hp / weight)
  const maxPw = Math.max(...validCars.map(c => c.hp / c.weight));
  const pwWinners = validCars.filter(c => Math.abs(c.hp / c.weight - maxPw) < 0.0001);
  if (pwWinners.length === 1) winners.powerToWeight = pwWinners[0].id;

  // 0-60: lowest seconds
  const minAccel = Math.min(...validCars.map(c => c.acceleration060));
  const accelWinners = validCars.filter(c => c.acceleration060 === minAccel);
  if (accelWinners.length === 1) winners.acceleration = accelWinners[0].id;

  // Price: lowest
  const minPrice = Math.min(...validCars.map(c => c.price));
  const priceWinners = validCars.filter(c => c.price === minPrice);
  if (priceWinners.length === 1) winners.price = priceWinners[0].id;

  // Braking: shortest
  const minBraking = Math.min(...validCars.map(c => c.brakingDistance600));
  const brakingWinners = validCars.filter(c => c.brakingDistance600 === minBraking);
  if (brakingWinners.length === 1) winners.braking = brakingWinners[0].id;

  // Lap Time: lowest seconds (fastest track time)
  const carsWithLapTime = validCars.filter(c => c.lapTimeSeconds && c.lapTimeSeconds > 0);
  if (carsWithLapTime.length > 0) {
    const minLap = Math.min(...carsWithLapTime.map(c => c.lapTimeSeconds));
    const lapWinners = carsWithLapTime.filter(c => c.lapTimeSeconds === minLap);
    if (lapWinners.length === 1) winners.lapTime = lapWinners[0].id;
  }

  // Downforce: highest lbs (maximum aerodynamic cornering grip)
  const carsWithDownforce = validCars.filter(c => typeof c.downforce === 'number' && c.downforce > 0);
  if (carsWithDownforce.length > 0) {
    const maxDf = Math.max(...carsWithDownforce.map(c => c.downforce));
    const dfWinners = carsWithDownforce.filter(c => c.downforce === maxDf);
    if (dfWinners.length === 1) winners.downforce = dfWinners[0].id;
  }

  return winners;
}

export function getPartWinners(parts: CarPart[]): Record<string, string | null> {
  const validParts = parts.filter(Boolean);
  if (validParts.length < 2) return {};

  const winners: Record<string, string | null> = {};

  // Best Overall Rating: highest
  const maxRating = Math.max(...validParts.map(p => p.overallRating));
  const ratingWinners = validParts.filter(p => p.overallRating === maxRating);
  if (ratingWinners.length === 1) winners.rating = ratingWinners[0].id;

  // Highest Quality Score: highest
  const maxQuality = Math.max(...validParts.map(p => p.qualityScore));
  const qualityWinners = validParts.filter(p => p.qualityScore === maxQuality);
  if (qualityWinners.length === 1) winners.qualityScore = qualityWinners[0].id;

  // Best Durability: highest
  const maxDurability = Math.max(...validParts.map(p => p.durabilityScore));
  const durabilityWinners = validParts.filter(p => p.durabilityScore === maxDurability);
  if (durabilityWinners.length === 1) winners.durability = durabilityWinners[0].id;

  // Most Reviewed / Community Verified
  const maxReviews = Math.max(...validParts.map(p => p.reviewCount));
  const reviewWinners = validParts.filter(p => p.reviewCount === maxReviews);
  if (reviewWinners.length === 1) winners.reviewCount = reviewWinners[0].id;

  // Verified Buyer %
  const maxBuyer = Math.max(...validParts.map(p => p.verifiedBuyerScore));
  const buyerWinners = validParts.filter(p => p.verifiedBuyerScore === maxBuyer);
  if (buyerWinners.length === 1) winners.verifiedBuyer = buyerWinners[0].id;

  // Best Value Score (Quality points per $1000)
  const maxValue = Math.max(...validParts.map(p => (p.qualityScore / p.price) * 1000));
  const valueWinners = validParts.filter(p => (p.qualityScore / p.price) * 1000 === maxValue);
  if (valueWinners.length === 1) winners.bestValue = valueWinners[0].id;

  // Lowest Price
  const minPrice = Math.min(...validParts.map(p => p.price));
  const priceWinners = validParts.filter(p => p.price === minPrice);
  if (priceWinners.length === 1) winners.price = priceWinners[0].id;

  return winners;
}

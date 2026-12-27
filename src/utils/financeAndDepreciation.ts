import { Car } from '../types';
import { calculateOwnershipCosts } from './ownershipCosts';

export interface FinanceParams {
  downPaymentPct: number; // e.g., 20 means 20%
  aprPct: number;         // e.g., 6.5 means 6.5%
  termMonths: number;     // 36 | 48 | 60 | 72
}

export type ValueCurveTier =
  | 'Blue-Chip Collector'
  | 'Limited Track Icon'
  | 'Exotic Supercar'
  | 'Enthusiast Sports'
  | 'Performance EV / Sedan';

export interface CarFinanceAndDepreciation {
  car: Car;
  tier: ValueCurveTier;
  purchasePrice: number;
  downPayment: number;
  loanPrincipal: number;
  monthlyPayment: number;
  totalLoanPayments: number;
  totalInterestPaid: number;
  yearlyValues: number[]; // length 6: [Year 0, Year 1, Year 2, Year 3, Year 4, Year 5]
  year5Value: number;
  fiveYearRetentionPct: number; // e.g. 108 for appreciating, 64 for depreciating
  fiveYearDepreciation: number; // positive = value lost, negative = value gained
  fiveYearMaintenance: number;
  trueFiveYearNetCost: number; // depreciation + interest + 5yr maintenance
  trueMonthlyOwnershipCost: number; // trueFiveYearNetCost / 60
}

/**
 * Classifies a vehicle's realistic 5-year market value retention profile based on
 * collectibility, limited production status, powertrain, and segment.
 */
function classifyValueCurve(car: Car): { tier: ValueCurveTier; factors: [number, number, number, number, number, number] } {
  const full = `${car.year} ${car.make} ${car.model} ${car.trim} ${car.category}`.toLowerCase();

  // Blue-chip appreciating or rock-solid collector legends
  if (
    full.includes('lfa') ||
    full.includes('carrera gt') ||
    full.includes('skyline gt-r') ||
    full.includes('r34') ||
    full.includes('ford gt') ||
    full.includes('f40') ||
    full.includes('chiron') ||
    full.includes('jesko') ||
    full.includes('valkyrie') ||
    full.includes('gt3 rs') ||
    full.includes('svj') ||
    full.includes('pista') ||
    full.includes('812 competizione') ||
    car.price >= 950000
  ) {
    return {
      tier: 'Blue-Chip Collector',
      factors: [1.0, 1.02, 1.045, 1.07, 1.095, 1.12]
    };
  }

  // Limited track specials & analog icons holding near flat
  if (
    full.includes('gt3') ||
    full.includes('gt4 rs') ||
    full.includes('sto') ||
    full.includes('tecnica') ||
    full.includes('black series') ||
    full.includes('765lt') ||
    full.includes('sf90') ||
    full.includes('revuelto') ||
    full.includes('zr1') ||
    full.includes('s2000') ||
    full.includes('nsx') ||
    full.includes('viper') ||
    car.category === 'Track Special'
  ) {
    return {
      tier: 'Limited Track Icon',
      factors: [1.0, 0.97, 0.955, 0.95, 0.955, 0.965]
    };
  }

  // Performance EVs & executive sedans (steeper tech depreciation curve)
  if (
    car.category === 'Electric/EV' ||
    full.includes('plaid') ||
    full.includes('taycan') ||
    full.includes('lucid') ||
    full.includes('ioniq 5 n')
  ) {
    return {
      tier: 'Performance EV / Sedan',
      factors: [1.0, 0.81, 0.69, 0.60, 0.53, 0.48]
    };
  }

  // Modern exotics & supercars
  if (car.category === 'Supercar' || car.category === 'Hypercar' || car.price >= 210000) {
    return {
      tier: 'Exotic Supercar',
      factors: [1.0, 0.91, 0.85, 0.81, 0.78, 0.76]
    };
  }

  // Performance Sedans
  if (car.category === 'Performance Sedan') {
    return {
      tier: 'Performance EV / Sedan',
      factors: [1.0, 0.85, 0.75, 0.67, 0.61, 0.56]
    };
  }

  // Enthusiast sports cars, hot hatches, and muscle cars
  return {
    tier: 'Enthusiast Sports',
    factors: [1.0, 0.89, 0.81, 0.75, 0.71, 0.68]
  };
}

export function calculateCarFinanceAndDepreciation(
  car: Car,
  params: FinanceParams,
  trackDaysPerYear = 2
): CarFinanceAndDepreciation {
  const purchasePrice = Math.max(1000, Math.round(car.price));
  const downPayment = Math.round(purchasePrice * (params.downPaymentPct / 100));
  const loanPrincipal = Math.max(0, purchasePrice - downPayment);

  const monthlyRate = params.aprPct / 100 / 12;
  const n = Math.max(12, params.termMonths);

  let monthlyPayment = 0;
  if (loanPrincipal > 0) {
    if (monthlyRate <= 0) {
      monthlyPayment = loanPrincipal / n;
    } else {
      const factor = Math.pow(1 + monthlyRate, n);
      monthlyPayment = (loanPrincipal * (monthlyRate * factor)) / (factor - 1);
    }
  }

  const roundedMonthly = Math.round(monthlyPayment);
  const totalLoanPayments = Math.round(monthlyPayment * n);
  const totalInterestPaid = Math.max(0, totalLoanPayments - loanPrincipal);

  const { tier, factors } = classifyValueCurve(car);
  const yearlyValues = factors.map((f) => Math.round(purchasePrice * f));
  const year5Value = yearlyValues[5];
  const fiveYearRetentionPct = Math.round((year5Value / purchasePrice) * 100);
  const fiveYearDepreciation = purchasePrice - year5Value; // negative means appreciation!

  const ownership = calculateOwnershipCosts(car, trackDaysPerYear);
  const fiveYearMaintenance = ownership.fiveYearMaintenance;

  // True 5-year net economic cost = Depreciation (or -Appreciation) + Loan Interest + 5-Yr Maintenance
  const trueFiveYearNetCost = Math.round(fiveYearDepreciation + totalInterestPaid + fiveYearMaintenance);
  const trueMonthlyOwnershipCost = Math.round(trueFiveYearNetCost / 60);

  return {
    car,
    tier,
    purchasePrice,
    downPayment,
    loanPrincipal,
    monthlyPayment: roundedMonthly,
    totalLoanPayments,
    totalInterestPaid,
    yearlyValues,
    year5Value,
    fiveYearRetentionPct,
    fiveYearDepreciation,
    fiveYearMaintenance,
    trueFiveYearNetCost,
    trueMonthlyOwnershipCost
  };
}

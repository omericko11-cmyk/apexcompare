export type UnitSystem = 'imperial' | 'metric';

export interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  trim: string;
  category: 'Supercar' | 'Sports Car' | 'Hypercar' | 'Muscle' | 'Performance Sedan' | 'Hot Hatch' | 'Electric/EV' | 'Track Special';
  price: number; // in USD
  hp: number; // Horsepower (bhp/hp)
  torque: number; // in lb-ft
  maxSpeed: number; // in mph
  weight: number; // in lbs
  acceleration060: number; // in seconds (0-60 mph)
  quarterMile: number; // in seconds
  engine: string; // e.g. "4.0L Twin-Turbo Flat-6"
  drivetrain: 'AWD' | 'RWD' | 'FWD';
  transmission: string;
  fuelEconomy: string; // e.g. "17 / 24 MPG" or "102 MPGe"
  brakingDistance600: number; // feet (60-0 mph)
  lapTime: string; // e.g. "6:49.33" (Nürburgring Nordschleife or benchmark lap time)
  lapTimeSeconds: number; // in seconds (for sorting & mathematical comparison)
  downforce: number; // in lbs of aerodynamic downforce
  downforceSpeedMph?: number; // speed at which downforce is measured (mph)
  cargoCapacity: number; // cu ft
  warranty: string;
  imageUrl: string;
  badge?: string;
  description: string;
  isCarImagerySynced?: boolean;
  carImagerySource?: string;
  carImageryTimestamp?: string;
  isAiGenerated?: boolean;
}

export interface ReviewSnippet {
  id: string;
  author: string;
  verifiedBuyer: boolean;
  rating: number; // 1-5
  date: string;
  comment: string;
  pros: string;
  cons: string;
}

export interface CarPart {
  id: string;
  name: string;
  category: 'Brakes & Rotors' | 'Turbos & Superchargers' | 'Suspension & Coilovers' | 'Exhaust Systems' | 'Performance Tires' | 'Cold Air Intake' | 'ECU Tuning & Electronics' | 'Wheels & Aero' | 'Cooling & Intercoolers';
  brand: string;
  partNumber: string;
  price: number; // in USD
  imageUrl: string;
  
  // Quality & Review Metrics
  overallRating: number; // 1.0 - 5.0
  reviewCount: number;
  verifiedBuyerScore: number; // e.g., 96%
  durabilityScore: number; // 1 - 10
  buildMaterial: string;
  warranty: string;
  easeOfInstallation: 'DIY Beginner' | 'DIY Intermediate' | 'Advanced DIY' | 'Professional Recommended';
  performanceGain: string;
  noiseVibrationHarshness: 'OEM Quiet' | 'Sport Aggressive' | 'Race Track Only';
  qualityScore: number; // 0 - 100 calculated metric
  
  compatibleVehicles: string[];
  description: string;
  reviews: ReviewSnippet[];
}

export interface ComparisonSlot<T> {
  id: string;
  item: T | null;
}

export type UpgradeCategory = 
  | 'Performance Exhaust'
  | 'Custom Wheels'
  | 'Aero & Spoilers'
  | 'Turbo & Induction'
  | 'Suspension'
  | 'Braking'
  | 'ECU Tune';

export interface AftermarketUpgrade {
  id: string;
  name: string;
  brand: string;
  category: UpgradeCategory;
  price: number; // USD
  hpDelta: number; // e.g. +25 HP
  torqueDelta: number; // in lb-ft
  weightDelta: number; // in lbs (negative means weight reduction)
  downforceDeltaLbs?: number; // e.g. +250 lbs at 120mph
  est060Reduction?: number; // e.g. -0.2s
  topSpeedDelta?: number; // in mph
  description: string;
  imageUrl: string;
  compatibleCarIds: string[]; // 'all' or specific car IDs like 'toyota-gr-supra-30'
  qualityRating: number;
  reviewCount: number;
  sku?: string;
  source?: 'catalog' | 'ymm';
  ymmVehicleLabel?: string;
}

export interface CustomBuild {
  baseCarId: string;
  buildName: string;
  installedUpgradeIds: string[];
  includeLabor: boolean;
}

export interface SavedBuild {
  id: string;
  buildName: string;
  baseCarId: string;
  baseCarName: string;
  installedUpgradeIds: string[];
  customUpgrades?: AftermarketUpgrade[];
  includeLabor: boolean;
  partsCost: number;
  laborCost: number;
  totalCost: number;
  createdAt: string;
  tunedCar: Car;
}

export interface SavedMatchup {
  id: string;
  title: string;
  description: string;
  carIds: string[];
  createdAt: string;
}

// YMM (Year-Make-Model) Cascading Database Types
export interface YmmSubPart {
  part_id: string;
  part_name: string;
  sku: string;
  cdn_query_string: string;
  price?: number;
  description?: string;
  imageUrl?: string;
}

export interface YmmPartCategory {
  category: string;
  sub_parts: YmmSubPart[];
}

export interface YmmTrim {
  trim: string;
  engine?: string;
  drivetrain?: string;
  part_categories: YmmPartCategory[];
}

export interface YmmModel {
  model: string;
  body_type?: string;
  trims: YmmTrim[];
}

export interface YmmMake {
  make: string;
  country?: string;
  models: YmmModel[];
}

export interface YmmYear {
  year: number;
  makes: YmmMake[];
}

export interface YmmCatalogDatabase {
  schema_version: string;
  standard: string;
  catalog: YmmYear[];
}

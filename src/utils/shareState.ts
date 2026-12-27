import { Car, CarPart, UnitSystem } from '../types';
import { NavTab } from '../components/Navbar';
import { INITIAL_CARS } from '../data/carsData';

export interface ShareBuildConfig {
  baseCarId: string;
  upgradeIds: string[];
  buildName: string;
}

export interface ShareableAppState {
  activeTab: NavTab;
  unitSystem: UnitSystem;
  selectedCars: (Car | null)[];
  selectedParts: (CarPart | null)[];
  buildConfig: ShareBuildConfig;
}

export interface ParsedShareState {
  tab?: NavTab;
  unitSystem?: UnitSystem;
  carIds?: string[];
  customCars?: Car[];
  partIds?: string[];
  buildBaseCarId?: string;
  buildModIds?: string[];
  buildName?: string;
}

const BUILT_IN_CAR_IDS = new Set(INITIAL_CARS.map((c) => c.id));
const VALID_TABS: NavTab[] = ['cars', 'parts', 'ymm', 'build', 'html'];

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Strips bulky or transient fields from custom/tuned cars so shared links remain compact.
 */
function compactCustomCar(car: Car): Car {
  const safeImg =
    car.imageUrl && car.imageUrl.length < 300 && !car.imageUrl.startsWith('data:')
      ? car.imageUrl
      : '/cars/porsche-911-gt3-rs.jpg';
  return {
    id: car.id,
    make: car.make,
    model: car.model,
    year: car.year,
    trim: car.trim,
    category: car.category,
    price: car.price,
    hp: car.hp,
    torque: car.torque,
    weight: car.weight,
    maxSpeed: car.maxSpeed,
    acceleration060: car.acceleration060,
    quarterMile: car.quarterMile,
    brakingDistance600: car.brakingDistance600,
    engine: car.engine,
    drivetrain: car.drivetrain,
    transmission: car.transmission,
    fuelEconomy: car.fuelEconomy,
    downforce: car.downforce,
    downforceSpeedMph: car.downforceSpeedMph,
    lapTime: car.lapTime,
    lapTimeSeconds: car.lapTimeSeconds,
    cargoCapacity: car.cargoCapacity,
    warranty: car.warranty,
    description: car.description,
    imageUrl: safeImg,
    badge: car.badge
  };
}

export function buildShareUrl(
  state: ShareableAppState,
  overrideTab?: NavTab
): string {
  const tab = overrideTab || state.activeTab;
  const params = new URLSearchParams();
  params.set('tab', tab);
  params.set('u', state.unitSystem);

  const activeCars = state.selectedCars.filter((c): c is Car => c !== null);
  const activeParts = state.selectedParts.filter((p): p is CarPart => p !== null);

  if (tab === 'cars' || activeCars.length > 0) {
    if (activeCars.length > 0) {
      params.set('cars', activeCars.map((c) => c.id).join(','));
      const nonBuiltIns = activeCars
        .filter((c) => !BUILT_IN_CAR_IDS.has(c.id))
        .slice(0, 2)
        .map(compactCustomCar);
      if (nonBuiltIns.length > 0) {
        try {
          const encoded = encodeBase64Url(JSON.stringify(nonBuiltIns));
          if (encoded.length < 1800) {
            params.set('cc', encoded);
          }
        } catch {
          // Ignore encoding failure
        }
      }
    }
  }

  if (tab === 'parts' && activeParts.length > 0) {
    params.set('parts', activeParts.map((p) => p.id).join(','));
  }

  if (tab === 'build' && state.buildConfig.baseCarId) {
    params.set('base', state.buildConfig.baseCarId);
    if (state.buildConfig.upgradeIds.length > 0) {
      params.set('mods', state.buildConfig.upgradeIds.join(','));
    }
    if (state.buildConfig.buildName.trim()) {
      params.set('bname', state.buildConfig.buildName.trim().slice(0, 60));
    }
  }

  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://apexcompare.app/';
  return `${base}?${params.toString()}`;
}

export function parseShareUrl(search: string): ParsedShareState | null {
  if (!search || search.length <= 1) return null;
  const params = new URLSearchParams(search);
  const hasAny =
    params.has('tab') ||
    params.has('cars') ||
    params.has('parts') ||
    params.has('base') ||
    params.has('mods');

  if (!hasAny) return null;

  const result: ParsedShareState = {};

  const rawTab = params.get('tab') as NavTab | null;
  if (rawTab && VALID_TABS.includes(rawTab)) {
    result.tab = rawTab;
  }

  const rawUnit = params.get('u');
  if (rawUnit === 'metric' || rawUnit === 'imperial') {
    result.unitSystem = rawUnit;
  }

  const rawCars = params.get('cars');
  if (rawCars) {
    const ids = rawCars
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    if (ids.length > 0) result.carIds = ids;
  }

  const rawCustom = params.get('cc');
  if (rawCustom) {
    try {
      const parsed = JSON.parse(decodeBase64Url(rawCustom));
      if (Array.isArray(parsed)) {
        result.customCars = parsed.filter(
          (c): c is Car => Boolean(c && typeof c.id === 'string' && typeof c.hp === 'number')
        );
      }
    } catch {
      // Ignore malformed custom car payload
    }
  }

  const rawParts = params.get('parts');
  if (rawParts) {
    const ids = rawParts
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    if (ids.length > 0) result.partIds = ids;
  }

  const rawBase = params.get('base');
  if (rawBase && rawBase.trim()) {
    result.buildBaseCarId = rawBase.trim();
  }

  const rawMods = params.get('mods');
  if (rawMods !== null) {
    result.buildModIds = rawMods
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const rawBname = params.get('bname');
  if (rawBname && rawBname.trim()) {
    result.buildName = rawBname.trim();
  }

  return result;
}

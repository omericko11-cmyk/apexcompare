import { AftermarketUpgrade, Car, UpgradeCategory, YmmSubPart } from '../types';
import { YMM_DATABASE } from '../data/ymmCatalogData';
import { getAccuratePartImage } from './partImages';

function mapYmmCategoryToUpgradeCategory(rawCategory: string, partName: string): UpgradeCategory {
  const cat = rawCategory.toLowerCase();
  const name = partName.toLowerCase();

  if (name.includes('exhaust') || name.includes('muffler') || name.includes('titanium') && name.includes('pipe') || name.includes('downpipe') || name.includes('header') || cat.includes('exhaust')) {
    return 'Performance Exhaust';
  }
  if (name.includes('wheel') || name.includes('rim') || name.includes('tire') || name.includes('michelin') || name.includes('forged') && name.includes('alloy') || cat.includes('wheel')) {
    return 'Custom Wheels';
  }
  if (name.includes('ecu') || name.includes('tune') || name.includes('inverter') || name.includes('software') || name.includes('controller') || name.includes('calibration') || cat.includes('ecu') || cat.includes('electronic')) {
    return 'ECU Tune';
  }
  if (cat.includes('brake') || name.includes('brake') || name.includes('rotor') || name.includes('caliper') || name.includes('pad')) {
    return 'Braking';
  }
  if (cat.includes('suspension') || name.includes('strut') || name.includes('coilover') || name.includes('damper') || name.includes('spring') || name.includes('sway') || name.includes('shock')) {
    return 'Suspension';
  }
  if (cat.includes('body') || cat.includes('aero') || cat.includes('exterior') || name.includes('spoiler') || name.includes('wing') || name.includes('diffuser') || name.includes('splitter') || name.includes('carbon') || name.includes('hood')) {
    return 'Aero & Spoilers';
  }
  return 'Turbo & Induction';
}

function estimatePerformanceDeltas(
  upgradeCategory: UpgradeCategory,
  partName: string,
  price: number
): { hpDelta: number; torqueDelta: number; weightDelta: number; downforceDeltaLbs?: number } {
  const n = partName.toLowerCase();

  if (upgradeCategory === 'Turbo & Induction') {
    if (n.includes('twin-turbo') || n.includes('turbocharger') || n.includes('supercharger')) {
      return { hpDelta: 58, torqueDelta: 64, weightDelta: 4 };
    }
    if (n.includes('motor') || n.includes('drive unit') || n.includes('powertrain')) {
      return { hpDelta: 45, torqueDelta: 55, weightDelta: -10 };
    }
    if (n.includes('intercooler') || n.includes('intake') || n.includes('plenum') || n.includes('manifold')) {
      return { hpDelta: 22, torqueDelta: 24, weightDelta: -6 };
    }
    if (n.includes('camshaft') || n.includes('head') || n.includes('fuel') || n.includes('injector')) {
      return { hpDelta: 32, torqueDelta: 28, weightDelta: -4 };
    }
    if (n.includes('clutch') || n.includes('flywheel') || n.includes('differential')) {
      return { hpDelta: 10, torqueDelta: 15, weightDelta: -14 };
    }
    return { hpDelta: 18, torqueDelta: 20, weightDelta: -5 };
  }

  if (upgradeCategory === 'Performance Exhaust') {
    const isTitanium = n.includes('titanium') || n.includes('inconel') || price >= 1800;
    return {
      hpDelta: isTitanium ? 24 : 16,
      torqueDelta: isTitanium ? 22 : 15,
      weightDelta: isTitanium ? -28 : -16
    };
  }

  if (upgradeCategory === 'ECU Tune') {
    return {
      hpDelta: n.includes('inverter') || n.includes('stage') ? 48 : 34,
      torqueDelta: n.includes('inverter') || n.includes('stage') ? 54 : 38,
      weightDelta: 0
    };
  }

  if (upgradeCategory === 'Aero & Spoilers') {
    const isWing = n.includes('wing') || n.includes('spoiler') || n.includes('diffuser') || n.includes('splitter') || n.includes('drs');
    const isCarbonPanel = n.includes('carbon') || n.includes('hood') || n.includes('roof') || n.includes('lid');
    return {
      hpDelta: 0,
      torqueDelta: 0,
      weightDelta: isCarbonPanel ? -24 : -8,
      downforceDeltaLbs: isWing ? (price >= 1500 ? 220 : 125) : 55
    };
  }

  if (upgradeCategory === 'Custom Wheels') {
    const isCarbonOrMag = n.includes('carbon') || n.includes('magnesium') || price >= 3500;
    return {
      hpDelta: 0,
      torqueDelta: 0,
      weightDelta: isCarbonOrMag ? -38 : -24
    };
  }

  if (upgradeCategory === 'Braking') {
    const isCarbonCeramic = n.includes('ceramic') || n.includes('carbon') || price >= 1200;
    return {
      hpDelta: 0,
      torqueDelta: 0,
      weightDelta: isCarbonCeramic ? -26 : -12
    };
  }

  // Suspension
  return {
    hpDelta: 0,
    torqueDelta: 0,
    weightDelta: n.includes('carbon') || n.includes('titanium') ? -18 : -10,
    downforceDeltaLbs: 35
  };
}

export function convertYmmSubPartToUpgrade(params: {
  part: YmmSubPart;
  category: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  targetCarId?: string;
}): AftermarketUpgrade {
  const { part, category, year, make, model, trim, targetCarId } = params;
  const upgradeCategory = mapYmmCategoryToUpgradeCategory(category, part.part_name);
  const price = part.price && part.price > 0 ? part.price : 595;
  const deltas = estimatePerformanceDeltas(upgradeCategory, part.part_name, price);
  const vehicleLabel = `${year} ${make} ${model}${trim ? ` ${trim}` : ''}`;

  return {
    id: `ymm-${part.part_id.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`,
    name: part.part_name,
    brand: `${make} OEM / Direct-Fit`,
    category: upgradeCategory,
    price,
    hpDelta: deltas.hpDelta,
    torqueDelta: deltas.torqueDelta,
    weightDelta: deltas.weightDelta,
    downforceDeltaLbs: deltas.downforceDeltaLbs,
    description:
      part.description ||
      `Direct-fit ${category} component engineered specifically for ${vehicleLabel}.`,
    imageUrl: part.imageUrl || getAccuratePartImage(`${category} ${upgradeCategory}`, part.part_name),
    compatibleCarIds: targetCarId ? [targetCarId] : ['all'],
    qualityRating: 4.9,
    reviewCount: 42,
    sku: part.sku,
    source: 'ymm',
    ymmVehicleLabel: vehicleLabel
  };
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function modelsMatch(carModel: string, ymmModel: string): boolean {
  const a = normalizeToken(carModel);
  const b = normalizeToken(ymmModel);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;

  // Handle common model base tokens (e.g., "911 gt3 rs" vs "911", "corvette z06" vs "corvette", "m4 competition" vs "m4 coupe")
  const aFirst = a.split(' ')[0];
  const bFirst = b.split(' ')[0];
  if (aFirst.length >= 2 && aFirst === bFirst) return true;

  return false;
}

/**
 * Finds vehicle-matched YMM catalog parts for any Car in the Build Your Own garage,
 * prioritizing exact model year and then closest same-generation year within +/- 4 years.
 */
export function getMatchingYmmUpgradesForCar(car: Car | undefined): AftermarketUpgrade[] {
  if (!car) return [];

  const targetMake = normalizeToken(car.make);
  const candidateMatches: { yearDiff: number; upgrades: AftermarketUpgrade[] }[] = [];

  for (const yearEntry of YMM_DATABASE.catalog) {
    const yearDiff = Math.abs(yearEntry.year - car.year);
    if (yearDiff > 5) continue;

    for (const makeEntry of yearEntry.makes) {
      const mNorm = normalizeToken(makeEntry.make);
      if (mNorm !== targetMake && !mNorm.includes(targetMake) && !targetMake.includes(mNorm)) {
        continue;
      }

      for (const modelEntry of makeEntry.models) {
        if (!modelsMatch(car.model, modelEntry.model)) continue;

        const collected: AftermarketUpgrade[] = [];
        for (const trimEntry of modelEntry.trims) {
          for (const catEntry of trimEntry.part_categories) {
            for (const subPart of catEntry.sub_parts) {
              collected.push(
                convertYmmSubPartToUpgrade({
                  part: subPart,
                  category: catEntry.category,
                  year: yearEntry.year,
                  make: makeEntry.make,
                  model: modelEntry.model,
                  trim: trimEntry.trim,
                  targetCarId: car.id
                })
              );
            }
          }
        }

        if (collected.length > 0) {
          candidateMatches.push({ yearDiff, upgrades: collected });
        }
      }
    }
  }

  if (candidateMatches.length === 0) return [];

  candidateMatches.sort((a, b) => a.yearDiff - b.yearDiff);
  // Deduplicate by part id while keeping closest model year match
  const seenIds = new Set<string>();
  const deduped: AftermarketUpgrade[] = [];
  for (const group of candidateMatches.slice(0, 2)) {
    for (const up of group.upgrades) {
      if (!seenIds.has(up.id)) {
        seenIds.add(up.id);
        deduped.push(up);
      }
    }
  }

  return deduped;
}

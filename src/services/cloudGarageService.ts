import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Car, CarPart, SavedBuild, SavedMatchup, UnitSystem } from '../types';

const VALID_CATEGORIES = new Set<Car['category']>([
  'Supercar',
  'Sports Car',
  'Hypercar',
  'Muscle',
  'Performance Sedan',
  'Hot Hatch',
  'Electric/EV',
  'Track Special'
]);

const VALID_DRIVETRAINS = new Set<Car['drivetrain']>(['AWD', 'RWD', 'FWD']);

/**
 * Ensures every Firestore document ID matches ^[a-zA-Z0-9_\-]+$ and length 1..128.
 */
export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeImageUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.length > 2000) {
    return fallback;
  }
  return trimmed;
}

function sanitizeCarCore(car: Car, docId?: string) {
  const safeId = sanitizeFirestoreId(docId || car.id, 'car');
  const category: Car['category'] = VALID_CATEGORIES.has(car.category)
    ? car.category
    : 'Sports Car';
  const drivetrain: Car['drivetrain'] = VALID_DRIVETRAINS.has(car.drivetrain)
    ? car.drivetrain
    : 'RWD';

  const core: Record<string, unknown> = {
    id: safeId,
    make: clampStr(car.make, 80, 'Custom') || 'Custom',
    model: clampStr(car.model, 120, 'Vehicle') || 'Vehicle',
    year: Math.round(clampNum(car.year, 1900, 2100, 2025)),
    trim: clampStr(car.trim, 120, 'Base'),
    category,
    price: Math.round(clampNum(car.price, 0, 100000000, 50000)),
    hp: Math.round(clampNum(car.hp, 0, 10000, 300)),
    torque: Math.round(clampNum(car.torque, 0, 10000, 300)),
    maxSpeed: Math.round(clampNum(car.maxSpeed, 0, 500, 155)),
    weight: Math.round(clampNum(car.weight, 0, 20000, 3400)),
    acceleration060: Math.round(clampNum(car.acceleration060, 0, 30, 4.5) * 100) / 100,
    quarterMile: Math.round(clampNum(car.quarterMile, 0, 40, 12.5) * 100) / 100,
    engine: clampStr(car.engine, 160, 'Custom Powertrain'),
    drivetrain,
    transmission: clampStr(car.transmission, 120, 'Automatic'),
    fuelEconomy: clampStr(car.fuelEconomy, 60, 'N/A'),
    brakingDistance600: Math.round(clampNum(car.brakingDistance600, 0, 400, 105)),
    lapTime: clampStr(car.lapTime, 30, 'N/A'),
    lapTimeSeconds: Math.round(clampNum(car.lapTimeSeconds, 0, 2000, 0) * 100) / 100,
    downforce: Math.round(clampNum(car.downforce, 0, 10000, 0)),
    cargoCapacity: Math.round(clampNum(car.cargoCapacity, 0, 200, 10) * 10) / 10,
    warranty: clampStr(car.warranty, 120, 'Standard'),
    imageUrl: safeImageUrl(car.imageUrl, '/cars/porsche-911-gt3-rs.jpg'),
    description: clampStr(car.description, 1000, '')
  };

  if (typeof car.downforceSpeedMph === 'number' && Number.isFinite(car.downforceSpeedMph)) {
    core.downforceSpeedMph = Math.round(clampNum(car.downforceSpeedMph, 0, 400, 150));
  }
  if (typeof car.badge === 'string' && car.badge.trim()) {
    core.badge = clampStr(car.badge, 80);
  }
  if (typeof car.isAiGenerated === 'boolean') {
    core.isAiGenerated = car.isAiGenerated;
  }

  return { safeId, core };
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  unitSystem: UnitSystem;
  activeCarIds: string[];
  activePartIds: string[];
}

export interface CloudGarageSnapshot {
  profile: UserProfileRecord | null;
  customCars: Car[];
  savedBuilds: SavedBuild[];
  savedSetups: SavedMatchup[];
  customParts: CarPart[];
}

/**
 * Ensures the root /users/{uid} parent document exists (Master Gate prerequisite).
 */
export async function ensureUserProfile(
  user: User,
  defaults: {
    unitSystem: UnitSystem;
    activeCarIds: string[];
    activePartIds: string[];
  }
): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeCarIds = defaults.activeCarIds
    .map((id) => sanitizeFirestoreId(id, 'car'))
    .slice(0, 4);
  const safePartIds = defaults.activePartIds
    .map((id) => sanitizeFirestoreId(id, 'part'))
    .slice(0, 4);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        uid: user.uid,
        displayName: clampStr(user.displayName, 120, 'Apex Driver'),
        email: clampStr(user.email, 254, ''),
        photoURL: safeImageUrl(user.photoURL, ''),
        unitSystem: defaults.unitSystem,
        activeCarIds: safeCarIds,
        activePartIds: safePartIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await setDoc(ref, payload);
      return {
        uid: payload.uid,
        displayName: payload.displayName,
        email: payload.email,
        photoURL: payload.photoURL,
        unitSystem: defaults.unitSystem,
        activeCarIds: safeCarIds,
        activePartIds: safePartIds
      };
    }

    const data = snap.data();
    const updatedDisplay = clampStr(user.displayName, 120, data.displayName || 'Apex Driver');
    const updatedEmail = clampStr(user.email, 254, data.email || '');
    const updatedPhoto = safeImageUrl(user.photoURL, data.photoURL || '');

    if (
      updatedDisplay !== data.displayName ||
      updatedEmail !== data.email ||
      updatedPhoto !== data.photoURL
    ) {
      await updateDoc(ref, {
        displayName: updatedDisplay,
        email: updatedEmail,
        photoURL: updatedPhoto,
        updatedAt: serverTimestamp()
      });
    }

    return {
      uid: user.uid,
      displayName: updatedDisplay,
      email: updatedEmail,
      photoURL: updatedPhoto,
      unitSystem: data.unitSystem === 'imperial' ? 'imperial' : 'metric',
      activeCarIds: Array.isArray(data.activeCarIds) ? data.activeCarIds.slice(0, 4) : [],
      activePartIds: Array.isArray(data.activePartIds) ? data.activePartIds.slice(0, 4) : []
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserWorkspacePrefs(
  uid: string,
  prefs: {
    unitSystem?: UnitSystem;
    activeCarIds?: string[];
    activePartIds?: string[];
  }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp()
  };

  if (prefs.unitSystem === 'metric' || prefs.unitSystem === 'imperial') {
    updatePayload.unitSystem = prefs.unitSystem;
  }
  if (Array.isArray(prefs.activeCarIds)) {
    updatePayload.activeCarIds = prefs.activeCarIds
      .filter(Boolean)
      .map((id) => sanitizeFirestoreId(id, 'car'))
      .slice(0, 4);
  }
  if (Array.isArray(prefs.activePartIds)) {
    updatePayload.activePartIds = prefs.activePartIds
      .filter(Boolean)
      .map((id) => sanitizeFirestoreId(id, 'part'))
      .slice(0, 4);
  }

  try {
    await updateDoc(ref, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Loads all user-owned cloud garage collections in parallel (bounded + owner-scoped).
 */
export async function loadAccountGarage(uid: string): Promise<CloudGarageSnapshot> {
  const carsPath = `users/${uid}/customCars`;
  const buildsPath = `users/${uid}/savedBuilds`;
  const setupsPath = `users/${uid}/savedSetups`;
  const partsPath = `users/${uid}/customParts`;

  try {
    const [profileSnap, carsSnap, buildsSnap, setupsSnap, partsSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDocs(query(collection(db, carsPath), where('ownerId', '==', uid), limit(60))),
      getDocs(query(collection(db, buildsPath), where('ownerId', '==', uid), limit(60))),
      getDocs(query(collection(db, setupsPath), where('ownerId', '==', uid), limit(60))),
      getDocs(query(collection(db, partsPath), where('ownerId', '==', uid), limit(60)))
    ]);

    const profileData = profileSnap.exists() ? profileSnap.data() : null;
    const profile: UserProfileRecord | null = profileData
      ? {
          uid,
          displayName: profileData.displayName || 'Apex Driver',
          email: profileData.email || '',
          photoURL: profileData.photoURL || '',
          unitSystem: profileData.unitSystem === 'imperial' ? 'imperial' : 'metric',
          activeCarIds: Array.isArray(profileData.activeCarIds) ? profileData.activeCarIds : [],
          activePartIds: Array.isArray(profileData.activePartIds) ? profileData.activePartIds : []
        }
      : null;

    const customCars: Car[] = carsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        make: data.make,
        model: data.model,
        year: data.year,
        trim: data.trim,
        category: data.category,
        price: data.price,
        hp: data.hp,
        torque: data.torque,
        maxSpeed: data.maxSpeed,
        weight: data.weight,
        acceleration060: data.acceleration060,
        quarterMile: data.quarterMile,
        engine: data.engine,
        drivetrain: data.drivetrain,
        transmission: data.transmission,
        fuelEconomy: data.fuelEconomy,
        brakingDistance600: data.brakingDistance600,
        lapTime: data.lapTime,
        lapTimeSeconds: data.lapTimeSeconds,
        downforce: data.downforce,
        downforceSpeedMph: data.downforceSpeedMph,
        cargoCapacity: data.cargoCapacity,
        warranty: data.warranty,
        imageUrl: data.imageUrl,
        badge: data.badge,
        description: data.description,
        isAiGenerated: data.isAiGenerated
      };
    });

    const savedBuilds: SavedBuild[] = buildsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        buildName: data.buildName,
        baseCarId: data.baseCarId,
        baseCarName: data.baseCarName,
        installedUpgradeIds: Array.isArray(data.installedUpgradeIds)
          ? data.installedUpgradeIds
          : [],
        includeLabor: Boolean(data.includeLabor),
        partsCost: data.partsCost || 0,
        laborCost: data.laborCost || 0,
        totalCost: data.totalCost || 0,
        createdAt: data.createdAtLabel || 'Synced',
        tunedCar: data.tunedCar as Car
      };
    });

    const savedSetups: SavedMatchup[] = setupsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        title: data.title,
        description: data.description || '',
        carIds: Array.isArray(data.carIds) ? data.carIds : [],
        createdAt: data.createdAtLabel || 'Synced'
      };
    });

    const customParts: CarPart[] = partsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        name: data.name,
        category: data.category as CarPart['category'],
        brand: data.brand,
        partNumber: data.partNumber || '',
        price: data.price || 0,
        imageUrl: data.imageUrl || '/parts/brakes.svg',
        overallRating: data.overallRating || 4.5,
        reviewCount: data.reviewCount || 0,
        verifiedBuyerScore: data.verifiedBuyerScore || 95,
        durabilityScore: data.durabilityScore || 9,
        buildMaterial: data.buildMaterial || '',
        warranty: data.warranty || '',
        easeOfInstallation:
          (data.easeOfInstallation as CarPart['easeOfInstallation']) || 'DIY Intermediate',
        performanceGain: data.performanceGain || '',
        noiseVibrationHarshness:
          (data.noiseVibrationHarshness as CarPart['noiseVibrationHarshness']) ||
          'Sport Aggressive',
        qualityScore: data.qualityScore || 90,
        compatibleVehicles: Array.isArray(data.compatibleVehicles) ? data.compatibleVehicles : [],
        description: data.description || '',
        reviews: []
      };
    });

    return { profile, customCars, savedBuilds, savedSetups, customParts };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }
}

export async function upsertCustomCar(uid: string, car: Car): Promise<void> {
  const { safeId, core } = sanitizeCarCore(car);
  const path = `users/${uid}/customCars/${safeId}`;
  const ref = doc(db, 'users', uid, 'customCars', safeId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { id: _ignoreId, ...updatableCore } = core;
      await updateDoc(ref, {
        ...updatableCore,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...core,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomCar(uid: string, carId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(carId, 'car');
  const path = `users/${uid}/customCars/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customCars', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertSavedBuild(uid: string, build: SavedBuild): Promise<void> {
  const safeId = sanitizeFirestoreId(build.id, 'build');
  const path = `users/${uid}/savedBuilds/${safeId}`;
  const ref = doc(db, 'users', uid, 'savedBuilds', safeId);
  const { core: tunedCarCore } = sanitizeCarCore(build.tunedCar);

  const updatableFields = {
    buildName: clampStr(build.buildName, 120, 'Custom Build') || 'Custom Build',
    baseCarId: sanitizeFirestoreId(build.baseCarId, 'car'),
    baseCarName: clampStr(build.baseCarName, 160, 'Custom Base Car') || 'Custom Base Car',
    installedUpgradeIds: (build.installedUpgradeIds || [])
      .map((u) => clampStr(u, 128))
      .filter(Boolean)
      .slice(0, 40),
    includeLabor: Boolean(build.includeLabor),
    partsCost: Math.round(clampNum(build.partsCost, 0, 10000000, 0)),
    laborCost: Math.round(clampNum(build.laborCost, 0, 1000000, 0)),
    totalCost: Math.round(clampNum(build.totalCost, 0, 100000000, 0)),
    createdAtLabel: clampStr(build.createdAt, 40, new Date().toLocaleDateString()),
    tunedCar: tunedCarCore
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...updatableFields,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: safeId,
        ...updatableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSavedBuildFromCloud(uid: string, buildId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(buildId, 'build');
  const path = `users/${uid}/savedBuilds/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedBuilds', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertSavedSetup(uid: string, setup: SavedMatchup): Promise<void> {
  const safeId = sanitizeFirestoreId(setup.id, 'setup');
  const path = `users/${uid}/savedSetups/${safeId}`;
  const ref = doc(db, 'users', uid, 'savedSetups', safeId);

  const safeCarIds = (setup.carIds || [])
    .map((id) => sanitizeFirestoreId(id, 'car'))
    .filter(Boolean)
    .slice(0, 4);
  if (safeCarIds.length === 0) return;

  const updatableFields = {
    title: clampStr(setup.title, 140, 'Saved Car Setup') || 'Saved Car Setup',
    description: clampStr(setup.description, 300, `${safeCarIds.length} vehicles`),
    carIds: safeCarIds,
    createdAtLabel: clampStr(setup.createdAt, 40, new Date().toLocaleDateString())
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...updatableFields,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: safeId,
        ...updatableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSavedSetupFromCloud(uid: string, setupId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(setupId, 'setup');
  const path = `users/${uid}/savedSetups/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedSetups', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCustomPart(uid: string, part: CarPart): Promise<void> {
  const safeId = sanitizeFirestoreId(part.id, 'part');
  const path = `users/${uid}/customParts/${safeId}`;
  const ref = doc(db, 'users', uid, 'customParts', safeId);

  const updatableFields = {
    name: clampStr(part.name, 140, 'Custom Part') || 'Custom Part',
    category: clampStr(part.category, 80, 'Brakes & Rotors') || 'Brakes & Rotors',
    brand: clampStr(part.brand, 80, 'Custom') || 'Custom',
    partNumber: clampStr(part.partNumber, 80, ''),
    price: Math.round(clampNum(part.price, 0, 1000000, 0)),
    imageUrl: safeImageUrl(part.imageUrl, '/parts/brakes.svg'),
    overallRating: Math.round(clampNum(part.overallRating, 0, 5, 4.5) * 10) / 10,
    reviewCount: Math.round(clampNum(part.reviewCount, 0, 1000000, 0)),
    verifiedBuyerScore: Math.round(clampNum(part.verifiedBuyerScore, 0, 100, 95)),
    durabilityScore: Math.round(clampNum(part.durabilityScore, 0, 10, 9) * 10) / 10,
    buildMaterial: clampStr(part.buildMaterial, 140, ''),
    warranty: clampStr(part.warranty, 120, ''),
    easeOfInstallation: clampStr(part.easeOfInstallation, 60, 'DIY Intermediate'),
    performanceGain: clampStr(part.performanceGain, 160, ''),
    noiseVibrationHarshness: clampStr(part.noiseVibrationHarshness, 60, 'Sport Aggressive'),
    qualityScore: Math.round(clampNum(part.qualityScore, 0, 100, 90)),
    compatibleVehicles: (part.compatibleVehicles || [])
      .map((v) => clampStr(v, 128))
      .filter(Boolean)
      .slice(0, 20),
    description: clampStr(part.description, 800, '')
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...updatableFields,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: safeId,
        ...updatableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomPartFromCloud(uid: string, partId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(partId, 'part');
  const path = `users/${uid}/customParts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customParts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

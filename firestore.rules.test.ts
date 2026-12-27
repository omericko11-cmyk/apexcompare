/**
 * Phase 0 Security Test Specification for ApexCompare Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected by firestore.rules.
 * Run against Firebase Rules Emulator if `@firebase/rules-unit-testing` is installed.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_SECURITY_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Read',
    operation: 'get',
    path: '/users/user_a',
    auth: null,
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedOwner(userId) requires request.auth != null'
  },
  {
    id: 2,
    name: 'Cross-User PII Read & Collection List',
    operation: 'list',
    path: '/users',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if false on /users/{userId}'
  },
  {
    id: 3,
    name: 'Unverified Email Profile Create',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: false },
    payload: { uid: 'user_a', displayName: 'Spoof', email: 'a@example.com' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() requires request.auth.token.email_verified == true'
  },
  {
    id: 4,
    name: 'Shadow Field Injection (isAdmin / role)',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: {
      uid: 'user_a',
      displayName: 'Alex',
      email: 'a@example.com',
      photoURL: '',
      unitSystem: 'metric',
      activeCarIds: [],
      activePartIds: [],
      isAdmin: true
    },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUserProfile() enforces keys().hasOnly([...])'
  },
  {
    id: 5,
    name: 'Identity Spoofing on Subcollection Create',
    operation: 'create',
    path: '/users/user_a/customCars/car_1',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_b', id: 'car_1', make: 'Porsche', model: '911' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUserCar() enforces data.ownerId == request.auth.uid'
  },
  {
    id: 6,
    name: 'Orphaned Subcollection Write Without Parent User Doc',
    operation: 'create',
    path: '/users/user_no_profile/savedBuilds/build_1',
    auth: { uid: 'user_no_profile', email: 'x@example.com', email_verified: true },
    payload: { ownerId: 'user_no_profile', id: 'build_1', buildName: 'Stage 2' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'hasParentUser(userId) enforces exists(/databases/$(database)/documents/users/$(userId))'
  },
  {
    id: 7,
    name: 'Path Variable ID Poisoning',
    operation: 'create',
    path: '/users/user_a/customCars/bad$id!with*invalid..chars',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_a', id: 'bad$id!with*invalid..chars' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(carId) enforces ^[a-zA-Z0-9_\\-]+$ and size <= 128'
  },
  {
    id: 8,
    name: 'Client-Forged createdAt Timestamp',
    operation: 'create',
    path: '/users/user_a/savedSetups/setup_1',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: {
      ownerId: 'user_a',
      id: 'setup_1',
      title: 'Track Trio',
      description: '3 cars',
      carIds: ['porsche-911-gt3-rs', 'corvette-z06-c8'],
      createdAtLabel: '12/26/2026',
      createdAt: '2020-01-01T00:00:00Z'
    },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time'
  },
  {
    id: 9,
    name: 'Immutable Field Mutation on Update',
    operation: 'update',
    path: '/users/user_a/savedBuilds/build_1',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { ownerId: 'user_b', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'affectedKeys().hasOnly([...]) excludes ownerId and createdAt'
  },
  {
    id: 10,
    name: 'Unbounded Array Flood on Saved Setup',
    operation: 'create',
    path: '/users/user_a/savedSetups/setup_2',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: {
      ownerId: 'user_a',
      id: 'setup_2',
      title: 'Flood',
      description: 'Too many',
      carIds: ['a', 'b', 'c', 'd', 'e', 'f'],
      createdAtLabel: 'today'
    },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidStringList(data.carIds, 1, 4)'
  },
  {
    id: 11,
    name: 'Oversized Base64 Image Blob Injection',
    operation: 'create',
    path: '/users/user_a/customCars/car_blob',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: {
      ownerId: 'user_a',
      id: 'car_blob',
      imageUrl: 'data:image/png;base64,' + 'A'.repeat(5000)
    },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'data.imageUrl is string && data.imageUrl.size() <= 2000'
  },
  {
    id: 12,
    name: 'Value Poisoning on Update (Invalid Type on Allowed Field)',
    operation: 'update',
    path: '/users/user_a/customCars/car_1',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { hp: '9999_not_a_number' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUserCar(incoming(), carId) wraps entire update block'
  }
];

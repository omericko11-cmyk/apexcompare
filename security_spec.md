# ApexCompare Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants & Master Gate Relationships
1. **Owner-Isolated Root Profile (`/users/{userId}`)**:
   - Every user profile contains PII (`email`). Only the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may `get`, `create`, `update`, or `delete` their own profile. Blanket `list` on `/users` is strictly forbidden.
2. **Master Gate Subcollections (`/users/{userId}/{subcollection}/{docId}`)**:
   - `customCars`, `savedBuilds`, `savedSetups`, and `customParts` belong strictly to `/users/{userId}`.
   - Every single-document read/write and subcollection operation verifies that the parent `/users/{userId}` document exists (Master Gate) and that `request.auth.uid == userId` AND `resource.data.ownerId == request.auth.uid`.
   - Deleting the parent user document immediately revokes subcollection access.
3. **Strict Temporal & Identity Integrity**:
   - `createdAt` MUST equal `request.time` on `create` and MUST remain immutable (`incoming().createdAt == existing().createdAt`) on `update`.
   - `updatedAt` MUST equal `request.time` on both `create` and `update`.
   - `ownerId` / `uid` MUST match `request.auth.uid` on `create` and remain immutable on `update`.
4. **Strict Boundary & Key Allowlists**:
   - Every string enforces explicit `.size()` bounds matching `firebase-blueprint.json` `maxLength`.
   - Every array enforces bounded `.size() <= MAX` and first-element type validation when non-empty.
   - Every `create` uses `hasAll([...]) && hasOnly([...])`; every `update` uses `affectedKeys().hasOnly([...])` wrapped by the full `isValid[Entity]()` blueprint validator.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Anonymous client attempts `GET /users/user_a`.
2. **Cross-User PII Access**: Verified `user_b` attempts `GET /users/user_a` or `LIST /users`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `CREATE /users/user_a`.
4. **Shadow Field Injection on Profile**: `user_a` creates `/users/user_a` with extra ghost field `isAdmin: true` or `role: "superadmin"`.
5. **Identity Spoofing on Subcollection**: `user_a` creates `/users/user_a/customCars/car_1` with `ownerId: "user_b"`.
6. **Orphaned Subcollection Write (Master Gate Bypass)**: `user_a` attempts `CREATE /users/user_a/savedBuilds/build_1` before `/users/user_a` exists.
7. **ID Poisoning Attack**: `user_a` attempts `CREATE /users/user_a/customCars/<200-char-or-invalid-chars-id>`.
8. **Client-Forged Timestamp**: `user_a` creates `/users/user_a/savedSetups/setup_1` with `createdAt` set to a past timestamp instead of `request.time`.
9. **Immutable Field Tampering**: `user_a` updates `/users/user_a/savedBuilds/build_1` attempting to alter `createdAt` or `ownerId`.
10. **Array Flood / Denial-of-Wallet**: `user_a` creates `/users/user_a/savedSetups/setup_1` with `carIds` containing 50 items (max allowed is 4) or non-string elements.
11. **Oversized String / Base64 Blob Injection**: `user_a` creates `/users/user_a/customCars/car_1` with a 50KB `imageUrl` string (max allowed is 2000).
12. **Value Poisoning on Update**: `user_a` updates allowed field `hp` on `/users/user_a/customCars/car_1` with a string `"9999"` instead of a valid number.

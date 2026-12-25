# Security Specification — Kotipoti Firestore Rules

## Data Invariants
1. **Default Deny**: All unspecified paths are denied by default (`match /{document=**}`).
2. **Owner Isolation**: Every user document and subcollection under `/users/{userId}/**` is accessible strictly when `request.auth != null && request.auth.uid == userId`.
3. **PII Split Isolation**: Contact fields (`email`, `phone`) live exclusively in `/users/{userId}/private/{docId}` and cannot appear on `/users/{userId}`.
4. **Strict Keys & Types**: Every `create` validates both `hasAll` and `hasOnly`, rejects shadow/ghost fields, enforces bounded string lengths and array sizes (`results.size() <= 25`), and validates document IDs via `^[a-zA-Z0-9_\-]+$`.
5. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` cannot change after creation; `createdAt` / `updatedAt` require `request.time`.
6. **Master Gate on Subcollections**: Writes to subcollections verify the parent `/users/{userId}` document exists.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/u1` -> PERMISSION_DENIED
2. Cross-user read of `/users/u1/private/info` as `u2` -> PERMISSION_DENIED
3. Shadow field injection `{ ...validProfile, isAdmin: true }` -> PERMISSION_DENIED
4. Identity spoofing `{ ownerId: "otherUser" }` in `/users/u1/favorites/f1` -> PERMISSION_DENIED
5. Negative demoBalance `-500` in `/users/u1` -> PERMISSION_DENIED
6. Forged timestamp `createdAt: "2020-01-01"` -> PERMISSION_DENIED
7. Oversized ID `/users/u1/favorites/` + 200-char ID -> PERMISSION_DENIED
8. Invalid tier enum `tier: "SuperAdmin"` -> PERMISSION_DENIED
9. Invalid sports pick enum `selection: "cheat"` -> PERMISSION_DENIED
10. Unbounded array `results` with 100 items in `/users/u1/draws/d1` -> PERMISSION_DENIED
11. Modifying immutable `createdAt` on `/users/u1` update -> PERMISSION_DENIED
12. Deleting append-only transaction log `/users/u1/transactions/t1` -> PERMISSION_DENIED

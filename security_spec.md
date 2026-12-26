# Security Specification — Royal BizEdge Firestore Rules

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document lives under `/users/{userId}` (profile) or `/users/{userId}/records/{recordId}` (business records). No user can ever read, list, create, update, or delete another user's documents.
2. **Master Gate Sync**: Operations on `/users/{userId}/records/{recordId}` verify ownership against the parent `/users/{userId}` document (`existsAfter` on create, `get` on read/update/delete).
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never be mutated after creation. `createdAt` (on create) and `updatedAt` (on create & update) must strictly equal `request.time`.
4. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **No Shadow Fields or Unbounded Data**: `create` enforces `hasAll` + `hasOnly`; `update` enforces `affectedKeys().hasOnly(...)`; all strings and maps enforce explicit `.size()` ceilings; all document IDs enforce `^[a-zA-Z0-9_\-]+$` (max 128 chars).
6. **PII & Secret Protection**: Owner email and business records (customer phones, GSTIN, PAN, patient EMR) are readable only by `isOwner(userId)`. Passwords and base64 images are never stored in Firestore.

## 2. "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-user read**: Authenticated user `uid_A` attempts `get /users/uid_B`.
2. **Cross-user list**: Authenticated user `uid_A` attempts `list /users/uid_B/records`.
3. **Identity spoofing on create**: `uid_A` creates `/users/uid_A/records/rec-1` with `{ ownerId: "uid_B", ... }`.
4. **Shadow/Ghost field on create**: `uid_A` creates `/users/uid_A` with extra field `isAdmin: true`.
5. **Shadow/Ghost field on update**: `uid_A` updates `/users/uid_A` with `{ displayName: "X", role: "super_admin" }`.
6. **Unverified email write**: User with `email_verified: false` attempts `create /users/uid_A`.
7. **ID poisoning**: `uid_A` creates `/users/uid_A/records/${"a".repeat(200)}` or with invalid chars `../evil`.
8. **Invalid collection enum**: `uid_A` creates `/users/uid_A/records/rec-1` with `collection: "admins"`.
9. **Client-forged timestamp**: `uid_A` creates `/users/uid_A/records/rec-1` with `createdAt: "2020-01-01T00:00:00Z"`.
10. **Immutable ownerId mutation**: `uid_A` updates `/users/uid_A/records/rec-1` changing `ownerId`.
11. **Oversized data map**: `uid_A` writes a `data` map with 100+ keys (`data.size() > 60`).
12. **Blanket collection query / root access**: Any user reads/writes `/admin/config` or `/shops/123` (blocked by default-deny catch-all).

## 3. Red Team Audit Summary
- **Identity Spoofing**: Blocked by `data.ownerId == request.auth.uid` and `isOwner(userId)` plus `incoming().ownerId == existing().ownerId`.
- **Email Spoofing**: Blocked because writes strictly require `request.auth.token.email_verified == true`.
- **PII Blanket Read**: Blocked because both `/users/{userId}` and `/users/{userId}/records/{recordId}` strictly enforce `isOwner(userId)` on `get` and `list`.
- **Shadow Update / Value Poisoning**: Blocked because `isValidUser` / `isValidRecord` wrap both `create` and `update`, and every `update` branch uses `affectedKeys().hasOnly(...)`.
- **Query Trust**: Blocked because `allow list` on `/users/{userId}/records/{recordId}` checks `isOwner(userId) && existing().ownerId == request.auth.uid`.
- **Orphaned Records**: Blocked by parent `existsAfter` check on `create` and `get` check on `update`/`delete`.

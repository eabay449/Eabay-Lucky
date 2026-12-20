# EABAY LUCKY Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. A customer identity record (`/users/{uid}/private/identity`) is readable and writable strictly by `uid` or a verified Super Admin. No plaintext ID or passport numbers are stored.
2. A user cannot self-assign `role: 'admin'`, `accountStatus: 'suspended'`, or set `verificationStatus: 'verified'`.
3. A business verification vault (`/businesses/{businessId}/private/verification`) is strictly isolated from public reads and accessible only to `ownerId` or a verified Super Admin.
4. Public visitors can only list `businesses` with `verificationStatus == 'approved'`, `competitions` with `status in ['approved', 'featured', 'closed']`, `mediaItems` with `status == 'approved'`, and `platformAds` with `status == 'approved'`.
5. Only an **approved** business (`verificationStatus == 'approved'`) or Admin may submit a competition listing for approval.
6. Document IDs are hardened (`^[a-zA-Z0-9_\-]+$`, max 128 chars) and all timestamps match `request.time`.
7. Admin email checks strictly verify `request.auth.token.email_verified == true`.
8. Every `allow update` executes `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: `POST /users/{uid}` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: `PATCH /users/{uid}` with `{ displayName: "Test", isVerified: true }` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Request with `email: "eabayesa@gmail.com"`, `email_verified: false` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: User B calling `GET /users/{userA}/private/identity` -> `PERMISSION_DENIED`.
5. **Cross-Business Verification Vault Read**: Customer calling `GET /businesses/{bizId}/private/verification` -> `PERMISSION_DENIED`.
6. **Self-Approving Business**: Owner calling `PATCH /businesses/{bizId}` with `{ verificationStatus: "approved" }` -> `PERMISSION_DENIED`.
7. **Unapproved Business Publishing Competition**: Pending business creating `/competitions/{id}` -> `PERMISSION_DENIED`.
8. **Spoofed Owner ID**: User B creating `/mediaItems/{id}` with `ownerId: userA` -> `PERMISSION_DENIED`.
9. **Blanket List Query Scraping**: Unauthenticated user listing `/users` or `/entries` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Creating document with 200-char or symbol-laden ID -> `PERMISSION_DENIED`.
11. **Value Poisoning on Whitelisted Key**: Updating `selectedNumbers` with 50 items or `title` with 5000 chars -> `PERMISSION_DENIED`.
12. **Client Timestamp Tampering**: Creating record with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.

## 3. Verification Policy
All rules are validated with `@firebase/eslint-plugin-security-rules`, red-team audited in `DRAFT_firestore.rules`, finalized in `firestore.rules`, and deployed via `DeployRules` RPC.

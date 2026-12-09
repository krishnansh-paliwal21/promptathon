# Security Specification — Smart Email Writing Assistant

## 1. Data Invariants

1. **Strict Ownership**: Every document in `/drafts/{draftId}` MUST have `owner_id == request.auth.uid`. A user can only read, list, create, update, or delete drafts they own.
2. **Verified Identity**: All writes (`create`, `update`, `delete`) require `request.auth != null && request.auth.token.email_verified == true`.
3. **Document ID Integrity**: `draftId` must match `^[a-zA-Z0-9_\-]+$` (max 128 chars) and `incoming().id == draftId`.
4. **Immutable Identifiers**: `id` and `owner_id` can NEVER be changed after document creation.
5. **Temporal Integrity**: `updated_at` must equal `request.time` (server timestamp) on both `create` and `update`.
6. **Strict Schema & Bounds**: Only the exact 9 allowed keys (`id`, `owner_id`, `recipient_role`, `purpose`, `tone`, `key_points`, `subject`, `body`, `updated_at`) are accepted; every string is bounded to prevent resource exhaustion; `recipient_role` and `tone` are restricted to explicit allowlists.
7. **Default Deny**: Any collection outside `/drafts/{draftId}` is explicitly denied (`allow read, write: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads MUST result in `PERMISSION_DENIED`:

1. **Unauthenticated Read/Write**: `request.auth == null` reading or creating `/drafts/draft_1`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting to create a draft.
3. **Identity Spoofing on Create**: User `uid_a` creating a draft with `owner_id: "uid_b"`.
4. **Cross-User Read (`get`)**: User `uid_b` calling `get` on `/drafts/draft_owned_by_a`.
5. **Cross-User List Scraping**: User `uid_b` listing `/drafts` without scoping to `owner_id == "uid_b"`.
6. **Cross-User Delete**: User `uid_b` attempting to delete `/drafts/draft_owned_by_a`.
7. **Owner Reassignment on Update**: User `uid_a` updating their own draft to set `owner_id: "uid_b"`.
8. **Shadow / Ghost Field Injection**: User `uid_a` adding an undeclared key such as `isAdmin: true` or `extra: "junk"` on create or update.
9. **Path Variable / ID Poisoning**: Creating `/drafts/invalid$id!with*spaces` or setting `data.id != draftId`.
10. **Value Poisoning (Oversized Body / Invalid Enum)**: Updating `subject` to >200 chars, `body` to >10000 chars, or `tone` to `"Aggressive"`.
11. **Client-Forged Timestamp**: Setting `updated_at` to an arbitrary past/future timestamp instead of `request.time`.
12. **Blank Required Fields**: Creating or updating a draft with `purpose: ""` or `subject: ""` or `body: ""`.

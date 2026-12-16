# Security Specification: StreamWatch Volunteer Dashboard

## 1. Data Invariants
- Volunteers operate without user accounts (no passwords or personal registration required).
- Site monitoring data, equipment schedules, announcements, forum posts, and dashboard config are publicly readable.
- Volunteers can ONLY:
  - Update `status`, `lastSampledDate`, `assignedVolunteerLead`, and `notes` on existing `/sites/{siteId}` documents (no create/delete, no changing `id`, `name`, `waterbody`, `team`, `frequency`, `nextDueDate`, or `subteam`).
  - Create valid `/forum/{postId}` posts (without setting `isPinned`, `isFlagged`, or `flagReason`, and with `replies` empty), append a single reply to `replies`, or flag a post (`isFlagged: true` + `flagReason`).
- Staff-only operations require a verified Firebase Auth Google account (`email_verified == true`) belonging to the bootstrap owner (`streamlined.watershedinstitute@gmail.com`), the coordinator (`jsmith@thewatershed.org`), `aidenshah07@gmail.com`, `jamie.caldwell@princeton.edu`, `jeffreysmith@princeton.edu`, or an allowlisted `/admins/{uid}` document:
  - Creating, renaming, modifying structural fields, or deleting `/sites/{siteId}`
  - Creating, updating, or deleting `/equipment/{equipmentId}`
  - Creating, updating, or deleting `/announcements/{announcementId}`
  - Deleting `/forum/{postId}`, dismissing flags, or pinning posts
  - Writing `/config/{configId}` (`siteContent` or `seedMeta`) and `/admins/{userId}`
- `/test/{docId}` permits only `get` for startup connection verification (`getDocFromServer`); all writes on `/test/{docId}` are denied.
- All document IDs, strings, maps, and arrays have strict type and length bounds matching `firebase-blueprint.json`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Oversized or malformed document ID injection (>128 chars or special characters like `../evil`).
2. 5MB `content` string payload (>4000 chars) on a `/forum/{postId}` create.
3. Unsanitized status value on `/sites/{siteId}` (e.g. `status: "corrupted"`).
4. Unauthenticated volunteer updating restricted site fields (`name`, `waterbody`, `team`, `nextDueDate`) or adding a shadow field (`isVerified: true`).
5. Unauthenticated creation or deletion of `/sites/{siteId}`.
6. Unauthenticated creation, update, or deletion of `/announcements/{announcementId}`.
7. Unauthenticated creation, update, or deletion of `/equipment/{equipmentId}`.
8. Unauthenticated write to `/config/siteContent` or `/config/seedMeta`.
9. Unauthenticated deletion of `/forum/{postId}` or clearing `isFlagged: false`.
10. Unauthenticated user creating a pre-pinned forum post (`isPinned: true`) or bulk-overwriting `replies` (>1 added or >100 items).
11. Unauthenticated write to `/test/connection` (`setDoc` / `deleteDoc`).
12. Email spoofing attack where `request.auth.token.email == 'streamlined.watershedinstitute@gmail.com'` but `request.auth.token.email_verified == false`.

## 3. Mitigation Matrix
- Default-deny catch-all `match /{document=**} { allow read, write: if false; }`.
- Strict `isValidId(id)` regex (`^[a-zA-Z0-9_-]+$`) and 128-character limit on all single-document targets (`get`, `create`, `update`, `delete`).
- Verified staff helper `isStaff()` enforcing `request.auth != null && request.auth.token.email_verified == true` plus allowlisted staff email or `/admins/{uid}` membership.
- Standalone `isValid*()` schema helpers enforcing required keys (`hasAll`), exact allowed keys (`hasOnly`), enum checks, and `.size()` bounds on every string, map, and array.
- Volunteer `sites` updates restricted with `incoming().diff(existing()).affectedKeys().hasOnly(['status', 'lastSampledDate', 'assignedVolunteerLead', 'notes'])` and `incoming().id == existing().id`.
- Volunteer `forum` updates restricted strictly to appending one valid reply (`affectedKeys().hasOnly(['replies'])`) or flagging (`affectedKeys().hasOnly(['isFlagged', 'flagReason']) && incoming().isFlagged == true`).

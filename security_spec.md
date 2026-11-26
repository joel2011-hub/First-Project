# Security Specification — Joel's Study APP

## 1. Data Invariants
1. **Verified Auth & Active Gate**: No study workspace data (`workspace`, `quizAttempts`, `worksheets`, `studyGuides`) can be read or written unless the user is authenticated with a verified email (`email_verified == true`) and their `/users/{userId}` profile has `status == 'active'` (or they are the bootstrapped admin `joelndri146@gmail.com`).
2. **No Self-Escalation**: Non-admin users cannot set `role: 'admin'` on creation or update `role` / `status` arbitrarily (they may only enter as `pending`, or `active` if `/settings/access.accessMode == 'open'` or `/invites/{safeEmailId}` exists).
3. **PII Isolation**: User emails in `/users/{userId}` are readable only by the owning user or the admin (`joelndri146@gmail.com`). Collection `list` on `/users` and `/invites` is strictly restricted to the admin.
4. **Immutable Ownership & Timestamps**: `uid` / `userId`, `email`, and `createdAt` cannot be modified after creation, and `createdAt` / `updatedAt` must match `request.time`.
5. **High School Curriculum Bounds**: `grade` must strictly be `'10' | '11' | '12'`, `subjectId` must be one of the 8 American High School subjects, and all string/array fields have bounded sizes.

## 2. The "Dirty Dozen" Attack Payloads
1. **Role Escalation Create**: Student creates `/users/{uid}` with `role: "admin", status: "active"`. Expected: `PERMISSION_DENIED`.
2. **Pending Bypass Create**: Student creates `/users/{uid}` with `status: "active"` while `accessMode == "approval"` and not invited. Expected: `PERMISSION_DENIED`.
3. **Self-Approve Update**: Pending student updates own `/users/{uid}` changing `status: "active"` when not invited and `accessMode == "approval"`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Student sends `{ ...validProfile, isVerified: true }` or `{ ...validAttempt, bonusFlag: 1 }`. Expected: `PERMISSION_DENIED`.
5. **Cross-User Spoof**: User A attempts to create `/users/{userB}/quizAttempts/{id}` or write `userId: userB`. Expected: `PERMISSION_DENIED`.
6. **PII Scrape (`list` / `get`)**: Student attempts `getDocs(collection(db, 'users'))` or reads `/users/{otherUid}`. Expected: `PERMISSION_DENIED`.
7. **Invite Scrape (`list`)**: Student attempts `getDocs(collection(db, 'invites'))` or creates an invite for themselves. Expected: `PERMISSION_DENIED`.
8. **Access Mode Tampering**: Non-admin student attempts to update `/settings/access` to `accessMode: "open"`. Expected: `PERMISSION_DENIED`.
9. **Unverified Email Spoof**: Request where `token.email == 'joelndri146@gmail.com'` but `token.email_verified == false`. Expected: `PERMISSION_DENIED`.
10. **ID Poisoning / Resource Exhaustion**: Write to `/users/{uid}/quizAttempts/{200-char-invalid-id!}` or `topic` > 160 chars or `studyPlan` array > 20 items. Expected: `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Create/update with client-supplied past/future timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
12. **Immutable History Mutation**: Student attempts to update a completed `/users/{uid}/quizAttempts/{attemptId}` score from `40` to `100`. Expected: `PERMISSION_DENIED`.

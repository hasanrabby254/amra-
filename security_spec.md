# Security Specification — আমরা (Amra)

## 1. Data Invariants
1. **Strict Two-User Access Cap**: `/roomMeta/main` holds at most 2 UIDs (`memberUids.size() <= 2`) and transitions atomically to `isLocked = true` when the second member joins. Once `isLocked == true`, no third user can join or access `/users`, `/messages`, or `/calls`.
2. **Zero PII in Firestore**: `/users/{userId}` and `/registrationGate/main` contain no email addresses, phone numbers, or addresses. Email is read strictly from `request.auth` / `auth.currentUser` on the client.
3. **Immutable Ownership & Temporal Integrity**: Every created document validates `senderUid == request.auth.uid` (or `uid == request.auth.uid` / `callerUid == request.auth.uid`), and all `createdAt` / `updatedAt` timestamps must match `request.time`.
4. **Action-Based Updates & Terminal State Locking**:
   - Messages can only be edited or soft-deleted by their original `senderUid`.
   - Delivery/seen receipts and `replyLaterFlag` / `replyLaterResolved` can only be toggled by the recipient (`senderUid != request.auth.uid`).
   - Calls reaching terminal statuses (`ended`, `declined`, `missed`) cannot be reopened or mutated.
5. **Path & Size Hardening**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and every string/array field has strict `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Third-User Registration Bypass**: A 3rd authenticated user attempts to update `/roomMeta/main` when `memberCount == 2` and `isLocked == true`.
2. **Unauthorized Message Read**: A 3rd user not in `/roomMeta/main.memberUids` attempts `get` or `list` on `/messages`.
3. **Sender Identity Spoofing**: Member A tries to create a message in `/messages/{id}` with `senderUid: memberB_uid`.
4. **Shadow Field Injection**: Member A attempts to create a user profile or message with an extra ghost key `isAdmin: true`.
5. **Client Timestamp Forgery**: Member A sends `createdAt: Timestamp(2020-01-01)` instead of `request.time` when creating a message.
6. **Cross-User Message Tampering**: Member B attempts to edit `text` or set `isDeleted: true` on a message sent by Member A.
7. **Receipt Tampering by Sender**: Member A attempts to mark their own sent message as `status: 'seen'` without Member B reading it.
8. **Terminal Call Reopening**: Either member attempts to change `/calls/{callId}` from `status: 'ended'` back to `status: 'active'`.
9. **Oversized String / Denial-of-Wallet**: Member A submits a message `text` > 4000 characters or `offerSdp` > 20000 characters.
10. **Path ID Poisoning**: Attacker attempts to create `/messages/..%2FroomMeta` or a 500-char document ID.
11. **Unbounded Array Injection**: Member A submits a `waveform` array with > 64 elements or non-number values.
12. **Profile Hijack**: Member A attempts to update `/users/{memberB_uid}` directly.

# Chat House Firestore Security Spec (Phase 0)

## 1. Data Invariants
1. A `UserPrivate` document (`/users/{userId}/private/info`) contains PII (`email`) and may only be read or written by the matching `userId` (`request.auth.uid == userId`) or a verified admin (`isAdmin()`).
2. No user may self-assign privileged roles in `/admins/{uid}` or modify `ownerId`/`senderId`/`createdAt` after creation.
3. A `ChatMessage` in `/groups/{groupId}/messages/{messageId}` cannot exist without an existing parent group `/groups/{groupId}` and must match both `groupId` and `request.auth.uid == senderId`.
4. Only current group members (verified via `/groups/{groupId}/members/{request.auth.uid}`) or verified admins can read or create group messages.
5. Every string field is strictly size-bounded (`maxLength` matches `firebase-blueprint.json`); no base64 blobs may be written to Firestore.
6. Every `createdAt` and `updatedAt` timestamp must strictly equal `request.time`.
7. Notifications can only be listed or read when `resource.data.userId == request.auth.uid` (enforced inside the rule, never delegated to the client).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Identity Spoofing on Message Create**: `senderId: "victim_uid"` while signed in as `attacker_uid` -> DENIED.
2. **Shadow Field Injection on User Create**: adding `isAdmin: true` or `isVerified: true` to `/users/{uid}` -> DENIED.
3. **Unverified Admin Email Spoof**: token `email: "mdfaruq0194@gmail.com"` with `email_verified: false` -> DENIED.
4. **PII Leak Attempt**: `attacker_uid` reading `/users/victim_uid/private/info` -> DENIED.
5. **Path ID Poisoning**: creating `/groups/<200-char-junk-id>` -> DENIED by `isValidId()`.
6. **Value Poisoning on Message Edit**: editing `content` to a 10,000-character string -> DENIED by `isValidChatMessage()`.
7. **Immortal Field Tampering**: updating `createdAt` or `ownerId` on `/groups/{groupId}` -> DENIED.
8. **Fake Client Timestamp**: creating a message with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> DENIED.
9. **Orphaned Message Write**: creating a message under nonexistent `/groups/ghost_group/messages/m1` -> DENIED by `exists()` parent check.
10. **Non-Member Snooping**: reading `/groups/{groupId}/messages/{messageId}` without membership doc -> DENIED.
11. **Self-Role Escalation**: creating `/admins/{request.auth.uid}` with `{ role: "owner" }` -> DENIED.
12. **Blanket Notification List Scraping**: listing `/notifications` without `where('userId', '==', auth.uid)` -> DENIED by `allow list`.

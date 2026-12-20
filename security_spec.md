# BloodLink Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Self-Assigned Admin**: Users registering in `/users/{userId}` can only choose `donor`, `patient`, or `blood_bank` (never `admin`), unless their verified Google email matches the bootstrapped project owner admin email (`254g1a47e4@srit.ac.in`).
2. **Immutable Privilege Flags**: Non-admin users can never alter `role`, `verified`, or `blocked` on `/users/{userId}`, `/donors/{donorId}`, or `/bloodBanks/{bankId}`.
3. **Strict PII Isolation**: Raw email, phone, and street address for individuals live strictly in `/users/{userId}/private/contact` (owner or admin only). Contact sharing during an active blood request requires an explicit record in `/bloodRequests/{requestId}/consents/{consentId}` readable only by the requester, responder, or admin.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerUid`, `requesterUid`, `donorUid`, `reporterUid`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must match `request.time`.
5. **Terminal State Locking**: Once a `bloodRequests/{requestId}` document reaches `fulfilled` or `cancelled`, non-admin users cannot reopen or modify it.
6. **Inventory Bounds**: Every blood group count (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) in `/bloodBanks/{bankId}` must be a non-negative integer `<= 10000`.
7. **Recipient-Scoped Notifications**: Only the recipient (`resource.data.recipientUid == request.auth.uid`) or an admin can read or mark a notification as read.
8. **Parent Existence Gate**: Subcollection writes in `/bloodRequests/{requestId}/responses/{responseId}` and `/consents/{consentId}` verify the parent request exists.

## 2. The "Dirty Dozen" Attack Payloads (All MUST fail with PERMISSION_DENIED)
1. **Privilege Escalation on Create**: Registering `/users/{uid}` with `role: "admin"` or `verified: true` as a non-admin email.
2. **Shadow Field Injection**: Creating `/donors/{uid}` with an extra undocumented field `isSuperVerified: true`.
3. **Email Spoofing**: Calling an admin endpoint with `email: "254g1a47e4@srit.ac.in"` and `email_verified: false`.
4. **Blanket PII Read**: Reading `/users/{otherUid}/private/contact` as an authenticated non-owner.
5. **Verification Tampering**: Updating `/bloodBanks/{bankId}` as owner with `verified: true`.
6. **Negative Blood Stock**: Updating `/bloodBanks/{bankId}` inventory with `"O-": -50`.
7. **ID Poisoning**: Creating `/reports/{150-char-invalid-id!@#}` with oversized or invalid characters.
8. **Terminal State Reopen**: Updating a `fulfilled` blood request back to `status: "open"` as requester.
9. **Spoofed CreatedAt Timestamp**: Creating `/bloodRequests/{id}` with a backdated client timestamp instead of `request.time`.
10. **Cross-User Notification Read**: Listing `/notifications` without scoping to `recipientUid == request.auth.uid`.
11. **Report Status Override**: Updating `/reports/{id}` as the reporter to set `status: "resolved"`.
12. **Consent Snooping**: Reading `/bloodRequests/{requestId}/consents/{consentId}` as a third-party user who is neither `requesterUid` nor `responderUid`.

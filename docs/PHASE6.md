# Phase 6 — Resident KYC & verification

## Principle

Generic multi-tenant identity verification. No real Aadhaar numbers, vendor credentials, or customer PG data are hard-coded.

`KYC_PROVIDER=stub` for development/CI. Real vendors plug in later via the same `KycProvider` interface.

## Reused models

- `ResidentKyc` — attempt history (consent fields added)
- `ResidentDocument` — available for artifacts later; not required for stub flow
- `TenantSettings.kycMandatory` + feature `kyc_enabled`

**No** duplicate tables (`KycAttempt`, `IdentityVerification`, etc.).

## Lifecycle (resident)

When KYC is required (`kyc_enabled` + `kycMandatory`):

```
PROFILE_PENDING → KYC_PENDING → KYC_VERIFIED → BED_ALLOCATED
```

When KYC is not required:

```
PROFILE_PENDING → BED_ALLOCATED   (Phase 5 compatible)
```

Notes:

- No new `PROFILE_COMPLETED` / `KYC_IN_PROGRESS` resident enums — profile completeness is derived; attempt progress uses `ResidentKyc.status` (`IN_PROGRESS`).
- Clients cannot PATCH KYC or lifecycle to `VERIFIED`.

## Attempt statuses (`KycStatus`)

`PENDING` → `IN_PROGRESS` → `VERIFIED` | `FAILED` | `EXPIRED`

Retries create a **new** `ResidentKyc` row. Latest attempt is queryable; history retained.

## Consent

Start requires `accepted: true` + `consentVersion` (default `kyc-consent-v1`).

Stored on attempt: `consentGivenAt`, `consentVersion`, `consentIp`.

Audit: `KYC_CONSENT_GIVEN`.

## Provider

```ts
interface KycProvider {
  startVerification(...)
  getVerificationStatus(...)
}
```

`StubKycProvider` — in-memory sessions; `simulate` for tests/dev. Never stores Aadhaar.

## APIs

| Method | Path | Role |
|--------|------|------|
| GET | `/kyc/me` | resident |
| POST | `/kyc/me/start` | resident (+ consent) |
| POST | `/kyc/me/refresh` | resident |
| POST | `/kyc/me/retry` | resident |
| POST | `/kyc/me/simulate` | resident (stub/dev) |
| GET | `/residents/:id/kyc` | owner/manager/staff |
| POST | `/webhooks/kyc/:provider` | signature/provider callback |

## Allocation gate

If KYC required → allocate only from `KYC_VERIFIED`.  
Else → `PROFILE_PENDING` (Phase 5).

## Security

- Never store full Aadhaar / OTP / raw credentials
- Only `provider` + `providerReferenceId` + status fields
- Tenant-scoped reads; webhook resolves tenant from KYC row
- Audit: `KYC_STARTED`, `KYC_STATUS_CHANGED`, `KYC_VERIFIED`, `KYC_FAILED`, `KYC_RETRY_STARTED`, `KYC_WEBHOOK_RECEIVED`

## Out of scope

Real DigiLocker/HyperVerge, payments, eSign, WhatsApp, check-in/checkout.

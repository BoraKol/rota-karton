# RotaKarton Security Architecture & Specification

## 1. Environment & Credential Isolation
- **Zero Hardcoded Secrets**: No API keys, Firebase project IDs, Firestore database IDs, or Firebase Storage bucket names exist anywhere in source code or JSON config files.
- **Server-Only Secrets**: `GEMINI_API_KEY`, `GEMINI_MODEL`, and rate-limit settings live exclusively in server-side `process.env` (Vercel Environment Variables / `.env.local`) and are NEVER prefixed with `VITE_`.
- **`.env`-Only Firebase & Storage Configuration**: All Firebase Auth, Firestore, and Firebase Storage parameters are loaded solely from `VITE_FIREBASE_*` environment variables at runtime via `src/infrastructure/config/env.ts`. Firebase Storage remains completely disabled unless both `VITE_FIREBASE_STORAGE_ENABLED="true"` and `VITE_FIREBASE_STORAGE_BUCKET` are explicitly configured in `.env`.
- **Sanitized Error Telemetry**: Cloud errors are mapped into sanitized domain error objects with zero PII (`email`, `uid`, `providerData`) or internal project/bucket identifiers leaked to the console or UI error boundary.

## 2. Client-Side Privacy Shield
- **Pre-Flight PII Scrubbing**: Before any messy travel notes are sent to `/api/gemini/organize`, `src/domain/services/piiScrubber.ts` deterministically redacts Turkish National IDs (TC Kimlik), phone numbers, email addresses, IBANs, payment card numbers, and PNR/reservation codes with `[GİZLENDİ]`.
- **Serverless Fragment Sharing**: `#plan=...` sharing encodes trip plans exclusively in the URL fragment (`window.location.hash`), which browsers never transmit in HTTP requests or server access logs.

## 3. Serverless API Hardening (`/api/*`)
- **HTTP Method & Size Enforcement**: Only `POST` with strict `256 KB` JSON payload ceiling on AI endpoints.
- **Bounded Rate Limiting**: Per-IP sliding-window rate limiter (`server/http/rateLimiter.ts`) with LRU key eviction to prevent abuse and unbounded memory growth.
- **Dual-Layer Anti-Hallucination Gate**: Deterministic input validation (`src/domain/services/inputGuard.ts`) blocks gibberish, absurd inputs, and prompt-injection patterns before invoking the model, paired with a semantic gate in structured JSON output.
- **Security Headers (`vercel.json`)**: Strict `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Cache-Control: no-store` for API endpoints.

## 4. Firestore Security Invariants (`firestore.rules`)
1. **Default-Deny Safety Net**: Every path outside `/users/{userId}` and `/users/{userId}/trips/{tripId}` is explicitly denied.
2. **Strict PII Isolation**: Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can access their own profile; `list` on `/users` is permanently `false`.
3. **Master Gate & Owner Isolation**: Trips require an existing parent `/users/{userId}` document, `ownerId == userId == request.auth.uid`, and verified email.
4. **Secure List Queries**: Listing trips strictly enforces `resource.data.ownerId == request.auth.uid` with zero `get()`/`exists()` fan-out inside `allow list`.
5. **Immutable Identity & Server Timestamps**: `uid`, `email`, `authProvider`, `id`, `ownerId`, and `createdAt` are immutable; timestamps must match `request.time`.
6. **Strict Schema & Volumetric Bounds**: Exact `hasAll`/`hasOnly` field whitelists, regex-validated IDs/ISO dates, and explicit `.size()` caps (`title <= 160`, `city <= 80`, `themes <= 12`, `days <= 14`, `packingItems <= 120`).

## 5. Firebase Storage Security Invariants (`storage.rules`)
1. **Global Default-Deny**: All storage paths are denied by default.
2. **Verified Owner Path Isolation**: Only `users/{userId}/trips/{tripId}/snapshot.json` is accessible to the verified authenticated owner.
3. **Strict Volumetric & MIME Enforcement**: Uploads must be `application/json`, `<= 512 KB`, and carry matching `ownerId` and `tripId` custom metadata.

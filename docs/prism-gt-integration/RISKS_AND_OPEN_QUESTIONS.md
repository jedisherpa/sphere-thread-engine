## Technical Risks
- CI fails due to missing `KIMI_API_KEY`/`TELEGRAM_BOT_TOKEN`/`WS_TOKEN_SECRET` (`engine/src/config/env.ts:00032-00060`, `.github/workflows/ci.yml:00025-00040`).
- Drizzle journal incomplete for 0002/0003 (`engine/drizzle/meta/_journal.json:00001-00019`).
- Worker throws on v1 commands (`engine/src/game/orchestrationService.ts:00066-00374`).

## Product Risks
- Status mismatch between v2 machine and Atlas/Hub queries (`engine/src/api/v1/atlasRoutes.ts:00059-00070`).
- Provider selector omits `kimi` in UI while default in env (`skins/council-nebula/src/pages/AdminDashboard.tsx:00093-00099`).

## Security Risks
- C2 routes unauthenticated; approval via boolean/header (`engine/src/api/v1/c2Routes.ts:00061-00118`).
- Citadel emergency/ratchet bypass conductor (`engine/src/api/v1/citadelRoutes.ts:00191-00212`).
- Player tokens cleartext; deployment docs expose apparent key (`DEPLOY_README.md:00122-00131`).

## Governance Risks
- No contact lens files; unknown DIDs may bypass (`governance/contact_lenses/README.md:00001-00004`).
- Counselor quorum lacks seed path (`engine/src/sphere/conductor.ts:00717-00746`).
- In-memory DID registry unauthenticated (`engine/src/sphere/didRegistry.ts:00008-00033`).

## Operational Risks
- No verified deployment evidence; release gates are templates (`deploy/OPERATIONAL_READINESS.md:00001-00055`).
- TMA excluded from root build (`package.json:00005-00008`).

## Ownership Risks
- Unclear whether TMA or C2 belongs in this service long-term.

## Unresolved Architecture
- v2/v1/C2 surface boundaries not fully resolved.
- Whether Citadel is constitutional or community governance.

## Required Human Decisions
- Rotate/revoke exposed key material.
- Decide C2 authentication model and Prism approval verification.
- Route Citadel actions through conductor or downgrade.
- Add contact lens data or fallback-deny policy.
- Decide TMA workspace status.
- Record owner decision on authority conflicts (C-001 et al.).

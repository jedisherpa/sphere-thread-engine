## Unit Tests
- Extend `engine/src/game/stateMachine.test.ts` and `engine/src/game/round2Assignment.test.ts` to cover all transitions and assignment counts.
- Add tests for `contactLensValidator` edge cases (`engine/src/governance/contactLensValidator.test.ts:00069-00121`).

## Contract Tests
- Verify v2 admin/player route schemas and token validation.
- Verify Sphere Thread envelope signing and hash advancement (`engine/src/sphere/conductor.ts:00440-00463`).

## Integration Tests
- Worker command execution for v2 lifecycle only.
- WebSocket broadcast on state change.
- TMA auth round-trip with valid/invalid initData.

## End-to-End Tests
- Extend `e2e/gameflow.test.ts` beyond home-page load to full v2 game creation through archive.
- Add governance denial path test.

## Failure Tests
- Unknown command type rejection.
- Quorum failure, degraded mode, prohibited intent.
- WebSocket unauthorized close handling.

## Security Tests
- Admin session hash timing safety.
- Telegram HMAC validation window.
- C2 endpoint unauthenticated access (must 401 after remediation).
- Cleartext token exposure audit.

## Governance Tests
- Contact lens permitted/prohibited enforcement.
- High-risk intent with/without approval.
- Citadel bypass detection (document as known gap until resolved).

## Accessibility Tests
- Keyboard navigation and ARIA on Council Nebula pages (`skins/council-nebula/src/pages/AdminGameConsole.tsx`).
- Contrast audit on TMA dark theme.

## Release Tests
- CI workflow with all required env vars.
- Docker Compose API + worker + DB smoke.
- Migration reproducibility on clean DB.

## Real-Runtime Acceptance Evidence
- `/api/health` returns 200 with config.
- v2 happy path: create → open lobby → join → submit rounds → deliberate → export.
- Worker processes only v2 commands.
- Sphere Thread event log contains signed envelopes.
- Rollback drill: revert to prior commit and verify state reload.

All gates require explicit pass logs at frozen commit before any production consideration.

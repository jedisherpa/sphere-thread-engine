## Applicable APIs (Current)
- `/api/v2/admin/...`: Admin session protected game lifecycle (`engine/src/api/v2/adminGameRoutes.ts:00104-00105`).
- `/api/v2/games/...`: Player access-token protected (`engine/src/api/v2/playerGameRoutes.ts:00065-00071`).
- `/api/v1/atlas`, `/api/v1/citadel`, `/api/v1/forge`, `/api/v1/hub`, `/api/v1/engine-room`: Telegram initData protected (`engine/src/api/v1/atlasRoutes.ts:00016-00016` et al.).
- `/api/v1/c2/...`: Schema + conductor validation only (`engine/src/api/v1/c2Routes.ts:00040-00323`).

## Events
- v2: Command status, state transitions, round progress, deliberation artifacts via WebSocket channels.
- Sphere Thread: `DISPATCH_MISSION`, `MISSION_REPORT`, signed client/ledger envelopes (`engine/src/sphere/conductor.ts:00483-00533`).
- Living Atlas: Governance proposals, votes, events in `governanceEvents` table.

## Schemas
- v2 core: `games`, `round1Responses`, `round2Responses`, `synthesisArtifacts` (`engine/src/db/schema.ts:00016-00184`).
- Sphere Thread: `sphereThreads`, `sphereEvents` with sequence/hash (`engine/src/db/schema.ts:00186-00249`).
- Structured synthesis: Clash/consensus/options/paradox/minority report (`engine/src/llm/service.ts:00017-00041`).
- Contact lens and high-risk intent registry: `governance/contact_lens_schema.json:00001-00070`, `governance/high_risk_intent_registry.json:00004-00071`.

## IPC
- Internal: `pg-boss` queue jobs; in-process conductor dispatch.
- WebSocket: `/ws/v2/{admin|player|deliberation}/{gameId}` with token auth.

## Media
None implemented. External QR service referenced in UI only (`skins/council-nebula/src/pages/AdminDeliberationJoinView.tsx:00038-00040`).

## Identity/Authentication
- Admin: Password + DB session hash + cookie (`engine/src/admin/passwordGate.ts:00008-00012`).
- Player: Bearer access token.
- TMA: Telegram `initData` HMAC + one-hour window (`engine/src/middleware/telegramAuth.ts:00025-00088`).
- C2: None at route level; relies on submitted DID and boolean approval.

## Versioning
No versioned cross-surface contracts. v2 and v1 route groups coexist without shared schema versioning.

## Errors
- v2: Transition assertion failures, token validation errors.
- Conductor: Halted/degraded state, prohibited intent, quorum failure, break-glass blocks (`engine/src/governance/contactLensValidator.ts:00051-00157`).
- C2: Schema validation only.

## Retry
LLM calls use `callWithRetry` (`engine/src/llm/openaiClient.ts:00046-00083`).

## Privacy
Participant names/emails, responses, Telegram IDs/profiles, governance events stored. Admin tokens hashed. Player tokens cleartext.

## Governance
Contact lens permitted/prohibited checks, high-risk Prism Holder approval (boolean/header), degraded-mode blocks, counselor quorum for material-impact. Citadel routes bypass conductor.

## Unsupported Details (Proposed — Interface Lock Required)
- Verified Prism Holder cryptographic signature verification.
- Cross-surface CDISS dispatch event schema.
- Telegram identity token contract adoption.
- Animation frame source contract.
- Shared event bus or notification schema.
- Unified identity authority across v2/v1/C2.
- Joeville world persistence or progression.

All above require explicit human approval and interface lock before any activation.

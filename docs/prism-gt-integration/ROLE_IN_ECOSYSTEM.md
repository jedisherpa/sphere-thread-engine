## Current Role
Predecessor service baseline supplying synchronous deliberation engine and Sphere Thread event spine for community and deliberation lineage. Implements host-controlled two-round lens-based sessions with WebSocket updates and Postgres persistence. Also hosts v1 Living Atlas Telegram surfaces and C2 mission dispatch as historical surfaces.

## Target Role
Retain as historical baseline for governance-participation engine. No elevation to active cross-surface runtime without explicit interface lock and human approval. Supplies deliberation artifacts and event logs as lineage reference only.

## Responsibilities (Evidence-Backed)
- Host synchronous game sessions via v2 admin/player routes (`engine/src/api/v2/adminGameRoutes.ts:00106-00159`, `engine/src/api/v2/playerGameRoutes.ts:00084-00174`).
- Manage participants, responses, synthesis artifacts, and exports (`engine/src/export/jsonExport.ts:00010-00029`).
- Emit real-time session updates over WebSockets (`engine/src/ws/hub.ts:00030-00132`).
- Maintain Sphere Thread transactional event log via conductor (`engine/src/sphere/conductor.ts:00382-00541`).
- Serve v1 Atlas/Citadel/Forge/Hub/Engine Room surfaces where backed by local tables (`engine/src/api/v1/atlasRoutes.ts:00016-00132`).

## Non-Responsibilities
- Verified identity, DID public-key management, or cryptographic Prism Holder approvals (in-memory DID registry only; `engine/src/sphere/didRegistry.ts:00008-00033`).
- Production-grade constitution/governance authority (validators exist but contact lenses absent and bypass paths present).
- Cross-repository ecosystem orchestration (no client, package export, or webhook evidence).
- Joeville implementation (no code evidence).

## Upstream Dependencies
- PostgreSQL for state and `pg-boss` queue (`engine/src/db/client.ts:00005-00009`, `docker-compose.yml:00032-00044`).
- OpenAI-compatible providers for LLM synthesis (`engine/src/llm/providers.ts:00021-00089`).
- Telegram initData for v1 TMA auth (`engine/src/middleware/telegramAuth.ts:00025-00088`).

## Downstream Consumers
None verified at frozen commit. Deliberation artifacts and Sphere Thread logs may serve as lineage for other surfaces, but no direct consumption contracts exist.

## Integration Boundaries
- v2 admin routes protected by admin session cookie (`engine/src/admin/middleware.ts:00006-00016`).
- v2 player routes protected by bearer access token (`engine/src/api/v2/playerGameRoutes.ts:00065-00071`).
- v1 TMA routes protected by Telegram HMAC (`engine/src/middleware/telegramAuth.ts:00070-00088`).
- C2 routes rely on schema validation and conductor only (no route middleware; `engine/src/api/v1/c2Routes.ts:00040-00323`).
- Separate security layers for admin, Telegram, and C2; no unified identity authority.

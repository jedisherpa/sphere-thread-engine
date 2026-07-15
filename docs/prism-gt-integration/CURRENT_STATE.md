## Plain-English Description
This repository implements a deliberation engine allowing a host to create live decision-making sessions, invite participants, assign epistemological lenses, collect two rounds of responses, and generate staged artifacts via LLM synthesizer. The v2 path uses queue-backed commands for lifecycle control. The v1 path adds Telegram Mini App surfaces and C2 mission dispatch. The repository is a monorepo with root package `council-engine` declaring workspaces only for `engine` and `skins/council-nebula` (`package.json:00001-00008`). TMA at `tma/` is excluded from workspaces (`package.json:00005-00008`, `tma/package.json:00001-00010`).

## Current Architecture
Primary entry `engine/src/index.ts:00033-00143` creates Express app, loads lens pack and governance policies, creates Sphere Conductor, starts `pg-boss`, mounts v2 and v1 routes, and upgrades `/ws/v2/...` WebSockets. Dedicated worker at `engine/src/index.worker.ts:00011-00015`. Docker Compose separates `engine-api` and `engine-worker` when `INLINE_WORKER_ENABLED=false` (`docker-compose.yml:00004-00030`). Root Dockerfile builds only backend engine (`Dockerfile:00018-00025`); skin Dockerfile serves `skins/council-nebula` separately.

Database ownership in PostgreSQL via Drizzle: `games`, `gamePlayers`, `round1Responses`, `round2Responses`, `synthesisArtifacts`, `commands`, `auditEvents`, `adminSessions` (`engine/src/db/schema.ts:00016-00184`); Sphere Thread tables `sphereThreads`, `sphereEvents`, `counselors` (`engine/src/db/schema.ts:00186-00249`); Living Atlas tables in `schemaAtlas.ts:00018-00123`. Queue uses `pg-boss` on `game.command` (`engine/src/queue/boss.ts:00004-00051`). Deliberation orchestration in `engine/src/game/orchestrationService.ts:00049-00404`. LLM abstraction supports Morpheus/Groq/Kimi with fallback (`engine/src/llm/providers.ts:00021-00098`, `engine/src/llm/service.ts:00181-00436`). Governance via `SphereConductor` (`engine/src/sphere/conductor.ts:00176-00804`) and `contactLensValidator` (`engine/src/governance/contactLensValidator.ts:00040-00157`).

## Implemented Features (Verified at Commit)
| Feature | Controlling Files/Symbols | Tests | Active Evidence |
|---------|---------------------------|-------|-----------------|
| Admin password unlock and session | `verifyAdminPassword`, `startAdminSession` (`engine/src/admin/passwordGate.ts:00008-00012`, `engine/src/admin/sessionService.ts:00015-00037`, `engine/src/api/v2/adminAuthRoutes.ts:00016-00058`) | None shown | Mounted in `index.ts:00093-00097` |
| Admin game creation/list/detail | `createAdminGameRoutes`, `createGame` (`engine/src/api/v2/adminGameRoutes.ts:00106-00159`, `engine/src/db/queries.ts:00025-00049`) | None shown | Yes |
| Round 2 assignment generation | `buildRound2Assignments`, `executeGameCommand` case `round2_assign` (`engine/src/game/round2Assignment.ts:00018-00080`, `engine/src/game/orchestrationService.ts:00110-00142`) | `engine/src/game/round2Assignment.test.ts:00004-00035` | Yes via worker |
| Game lifecycle state machine | `canTransition`, `executeGameCommand` (`engine/src/game/stateMachine.ts:00001-00052`, `engine/src/game/orchestrationService.ts:00030-00047`) | `engine/src/game/stateMachine.test.ts:00004-00017` | Yes |
| Queue-backed command execution | `enqueueGameCommand`, `processGameCommandJob` (`engine/src/queue/boss.ts:00031-00051`, `engine/src/queue/jobs/gameCommandJob.ts:00006-00093`) | `engine/src/queue/worker.test.ts:00020-00024` | Yes if worker inline/dedicated |
| Sphere Thread C2 event spine | `createC2Routes`, `SphereConductor.dispatchIntent` (`engine/src/api/v1/c2Routes.ts:00040-00323`, `engine/src/sphere/conductor.ts:00382-00541`) | `engine/src/governance/contactLensValidator.test.ts:00069-00121` | Yes, mounted |
| Live WebSocket updates | `WebSocketHub`, `authorizeSocketChannel` (`engine/src/ws/hub.ts:00030-00132`, `engine/src/ws/auth.ts:00004-00032`) | None shown | Yes |

## Partial Features (Code Exists, Incomplete Workflows)
| Partial Feature | What Exists | What Is Missing | Evidence |
|-----------------|-------------|-----------------|----------|
| Root build/deploy of TMA | Complete `tma/` Vite/React package | Excluded from root workspaces and Dockerfile | `package.json:00005-00008`, `Dockerfile:00005-00025` |
| v1 command-producing routes | Citadel/Engine Room/Forge/Hub create command rows | Worker `executeGameCommand` throws on unknown types | `engine/src/api/v1/citadelRoutes.ts:00164-00185`, `engine/src/game/orchestrationService.ts:00066-00374` |
| Governance policy enforcement | Policy loader and validator exist | No contact lens JSON files in `governance/contact_lenses` | `governance/contact_lenses/README.md:00001-00004`, `engine/src/governance/contactLensValidator.ts:00078-00100` |
| Counselor quorum | `SphereConductor` enforces for material-impact | No seed path or admin API for `counselors` table | `engine/src/sphere/conductor.ts:00717-00746`, `engine/src/db/schema.ts:00235-00249` |
| C2 authentication | Schema and conductor validation | No route-level auth; Prism approval via boolean/header | `engine/src/api/v1/c2Routes.ts:00061-00118`, `engine/src/api/v1/c2Routes.ts:00070-00073` |

## Planned Features (Labeled; Not Implemented)
These appear only in documentation or unmerged paths and are not production behavior at the commit.
- Hetzner production deployment at `https://www.shamanyourself.com` (deployment guide only; no logs).
- BotFather-registered Telegram Mini App (instruction only).
- One-command deploy via `deploy/deploy.sh` (script present; no run evidence).
- AI governance review command (queued but not executed by worker).

## Maturity
Functional Alpha for v2 synchronous game; Prototype/Integrated Alpha for Living Atlas and C2. Testing: Prototype (narrow unit tests for state/assignment/governance; e2e only home-page check in `e2e/gameflow.test.ts:00003-00006`). Security/Governance: Prototype with bypass risks (C2 unauthenticated; Citadel bypasses conductor). Operations/Release: Prototype (CI configured but no results; release gates are templates in `deploy/OPERATIONAL_READINESS.md:00001-00055`). Production readiness: Not production-ready.

## Known Limitations and Concrete Code Evidence
- Env schema requires `KIMI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `WS_TOKEN_SECRET` but CI omits them (`engine/src/config/env.ts:00032-00060`, `.github/workflows/ci.yml:00025-00040`).
- Drizzle journal lists only 0000/0001; 0002/0003 migrations untracked (`engine/drizzle/meta/_journal.json:00001-00019`, `engine/drizzle/0002_living_atlas.sql:00001-00097`).
- Player tokens stored in cleartext (`engine/src/db/schema.ts:00047-00047`).
- WebSocket unauthorized close lacks 1008 code (`engine/src/ws/hub.ts:00058-00063`).
- Deployment docs contain apparent Kimi key literal (`DEPLOY_README.md:00122-00131`).

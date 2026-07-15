## Target Internal Architecture (Justified by Synthesis)
Retain current working architecture at frozen commit without alteration. No new shared event bus, identity authority, or media contract introduced for this repository. Local-first ownership of game state, responses, synthesis artifacts, admin sessions, commands, audit events, Sphere Thread ledger, and Living Atlas tables preserved exactly as implemented.

## Components (Current, No Change)
- API layer: Express with v2 admin/player routes and v1 Atlas/Citadel/Forge/Hub/Engine Room/C2 routes (`engine/src/index.ts:00093-00110`).
- Queue and orchestration: `pg-boss` on `game.command`; `executeGameCommand` limited to v2 types (`engine/src/queue/boss.ts:00031-00051`, `engine/src/game/orchestrationService.ts:00066-00374`).
- State: PostgreSQL via Drizzle with explicit schema files (`engine/src/db/schema.ts:00016-00249`, `engine/src/db/schemaAtlas.ts:00018-00123`).
- Governance: `SphereConductor` for transactional event logging and intent validation (`engine/src/sphere/conductor.ts:00382-00541`); contact lens validator (`engine/src/governance/contactLensValidator.ts:00040-00157`).
- WebSockets: Channel-specific authorization for admin/player/deliberation (`engine/src/ws/hub.ts:00107-00132`).
- LLM: Provider abstraction with retry and structured output (`engine/src/llm/service.ts:00181-00436`).

## State Ownership
PostgreSQL remains sole owner of all listed tables. `pg-boss` schema separate. No migration of state to external services.

## Interfaces
- Internal: Command queue, WebSocket hub, orchestration service, conductor dispatch.
- External: v2 REST, v1 REST, WebSocket upgrades, Telegram initData validation. All boundaries unchanged.

## Data Flows
Unchanged from current: Admin creates game → enqueue command → worker executes transition → participant joins/submits → LLM synthesis → artifact storage → WebSocket broadcast. C2 dispatch remains transactional within conductor. v1 surfaces remain separate from v2 state machine.

## Governance Boundaries
Three separate layers preserved: admin session gate, Telegram HMAC gate, C2 conductor validation. No unification or bypass removal without explicit human approval and interface lock. Citadel routes remain outside conductor path.

## Migration
None required. Existing Drizzle migrations and journal state retained as-is.

## Explicit Non-Goals
- Introduction of Telegram, persona, broadcast, learning, community, world, animation, agent, or convenience layers that bypass governance or identity boundaries.
- Shared runtime state or central platform.
- Retirement or consolidation of v2/v1/C2 surfaces without owner decision.
- Addition of verified Prism Holder signature verification or contact lens seeding (these are unresolved and marked proposed elsewhere).

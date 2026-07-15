## Dependency-Ordered Workstreams
Workstream 1: Stabilize environment and migrations (blocks all others).
- Task 1.1: Align required vars across `env.ts`, CI, Playwright, Compose, `deploy/setup_env.sh` (include `ADMIN_PANEL_PASSWORD`, `LENS_PACK`, `KIMI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `WS_TOKEN_SECRET`).
- Likely files: `engine/src/config/env.ts:00032-00060`, `.github/workflows/ci.yml:00025-00040`, `deploy/setup_env.sh:00022-00056`.
- Dependencies: None.
- Interface lock: None.
- Tests: CI build/test pass with explicit vars.
- Migration: None.
- Rollback: Revert env alignment.
- Completion evidence: CI logs showing required vars set and migrations succeed.
- Human approval: Required for any secret rotation.

Workstream 2: Repair migration metadata and schema config.
- Task 2.1: Update `_journal.json` and `drizzle.config.ts` to track 0002/0003.
- Likely files: `engine/drizzle/meta/_journal.json:00001-00019`, `engine/drizzle.config.ts:00003-00009`.
- Dependencies: Workstream 1.
- Interface lock: None.
- Tests: Clean DB migration run and journal verification.
- Completion evidence: Journal lists all migrations; schema includes atlas/sphere tables.

Workstream 3: Resolve partial v1 command workflows or remove endpoints.
- Task 3.1: Add worker handlers or mark unsupported v1 commands.
- Likely files: `engine/src/game/orchestrationService.ts:00066-00374`, `engine/src/api/v1/citadelRoutes.ts:00164-00185`.
- Dependencies: Workstream 1.
- Interface lock: Required for any new command type.
- Tests: Worker rejects or processes known types only.
- Completion evidence: No unknown command exceptions in logs.

Workstream 4: Governance bypass remediation (C2 auth, approval, contact lenses, Citadel routing).
- Task 4.1: Add route middleware for C2; replace boolean approval with signature mechanism.
- Task 4.2: Seed or deny policy for unknown DIDs.
- Likely files: `engine/src/api/v1/c2Routes.ts:00040-00323`, `engine/src/governance/contactLensValidator.ts:00078-00100`.
- Dependencies: Workstream 1, human decision on authority.
- Interface lock: Required for approval schema.
- Tests: Governance matrix tests for denial paths.
- Human approval: Required before any C2 exposure.

Workstream 5: Normalize statuses across v2/Atlas/Hub.
- Task 5.1: Update queries and UI to use `deliberation_running` etc.
- Likely files: `engine/src/api/v1/atlasRoutes.ts:00059-00070`, `engine/src/game/stateMachine.ts:00001-00013`.
- Dependencies: Workstream 1.
- Interface lock: None.
- Tests: Status consistency checks.

Interface locks are required for all governance remediation tasks and new command types.

## Milestones
- M1: Env/CI/migration fixes complete (evidence: CI pass, migration journal updated).
- M2: v1 command resolution (evidence: worker test coverage).
- M3: Governance remediation with approvals (evidence: signed HD record).
- Rollback at each milestone via git revert of changed files.

## Completion Evidence
All tasks cite concrete file/symbol changes at commit. No task marked complete until tests and human approval recorded.

## Goal
Produce evidence-first documentation suite for `jedisherpa/sphere-thread-engine` at frozen commit, strictly separating current/partial/planned behavior with concrete citations.

Repository state is verified at the frozen commit ca6ce6250250f1963bdd1bf0e7127e361847000a with all claims limited to executable code, tests, workflows, manifests at this commit.

## Canonical Sources
- Frozen repository report sections 1–16.
- Production baseline: `main` at `ca6ce6250250f1963bdd1bf0e7127e361847000a`.
- Shared artifacts: `discovery/repository-registry.yml`, `discovery/production-sources.yml`, `discovery/contradiction-log.md`, `discovery/authority-hierarchy.md`.
- Central integration repository: https://github.com/jedisherpa/prism-gt-broadcast-integration.

## Production Branch and Repository-State Requirements
Branch `main`, commit `ca6ce6250250f1963bdd1bf0e7127e361847000a`. All claims limited to executable code, tests, workflows, manifests at this commit. Recent remote branches excluded.

## Architecture Summary
Monorepo with engine workspace implementing v2 deliberation, v1 TMA, C2 conductor. Separate Dockerfiles and workspaces for skin/TMA. Three distinct security layers. State in Postgres with `pg-boss`. No shared event bus with other repositories.

## Implementation Boundaries
Current behavior only. No inference of integration from shared names. No addition of Telegram/persona/broadcast layers bypassing governance. Planned items labeled and never described as complete. Unresolved interfaces marked `Proposed — interface lock required`.

## Required Discovery
- Re-run CI with explicit env vars and capture logs.
- Verify migrations on clean DB.
- Security test C2 endpoints.
- Inspect any live deployment for commit match.

## Verification
Evidence-first: every claim cites file/symbol/test/workflow. Authority hierarchy applied (executable code Rank 1). Contradictions preserved (e.g., C-001).

## Human Approvals
Required for: secret rotation, C2 auth model, Citadel routing decision, contact lens policy, TMA workspace status, any interface lock.

## Prohibitions
No bypass of governance/identity boundaries. No speculative field-level schemas. No description of planned work as complete. No override of CDISS/security policy.

## Done Conditions
- Exactly ten files returned in specified order.
- All current-state claims cite concrete evidence at commit.
- Combined content >=13000 characters.
- No commentary outside file blocks.
- Manifest uses exact top-level keys.

# sphere-thread-engine

**Purpose:** Queue-backed Postgres/WebSocket governance-participation engine supplying synchronous deliberation sessions, lens-based participation, and Sphere Thread event lineage for community decision-making workflows.

**Current ecosystem role:** Predecessor service baseline (registry scope `in_scope_historical`, status `predecessor_service`, category `synchronous deliberation engine`). Supplies community and deliberation lineage via v2 Council Nebula game lifecycle, v1 Living Atlas surfaces, and C2/Sphere Thread conductor. No verified runtime integration edges to other Prism GT surfaces at frozen commit.

**Target ecosystem role:** Maintain as historical baseline for synchronous deliberation engine; no new cross-surface contracts activated without interface lock. Retains local-first ownership of game state, responses, synthesis artifacts, and Sphere Thread event log.

**Exact analyzed production baseline:** Production branch `main`, baseline commit `ca6ce6250250f1963bdd1bf0e7127e361847000a`. Registry reference: https://github.com/jedisherpa/prism-gt-broadcast-integration. All claims cite files, symbols, tests, or workflows at this commit only.

**Document index:**
- `CURRENT_STATE.md`: Implemented, partial, and planned behavior with code evidence.
- `ROLE_IN_ECOSYSTEM.md`: Responsibilities, dependencies, boundaries.
- `TARGET_ARCHITECTURE.md`: Target internal architecture justified by synthesis.
- `INTEGRATION_CONTRACTS.md`: APIs, events, schemas, errors; unsupported details marked `Proposed — interface lock required`.
- `IMPLEMENTATION_PLAN.md`: Dependency-ordered workstreams, tasks, tests, approvals.
- `TEST_AND_ACCEPTANCE_PLAN.md`: Unit, contract, integration, security, governance gates.
- `RISKS_AND_OPEN_QUESTIONS.md`: Technical, security, governance, operational risks.
- `AGENT_HANDOFF.md`: Canonical sources, verification rules, done conditions.
- `implementation-manifest.yaml`: Machine-readable manifest with top-level keys.

**Freshness/update policy:** This suite is evidence-first and synchronized to the frozen repository report at commit `ca6ce6250250f1963bdd1bf0e7127e361847000a`. Updates require re-verification against executable code, tests, workflows, and manifests at the same commit. No changes to current implemented behavior without new evidence at Rank 1–4 in the authority hierarchy. Planned work is never described as complete.

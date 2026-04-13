# Competitive Parity Integration Summary

## Scope

This branch integrates all five rebased competitive-parity stages on top of the current engine `origin/main` baseline.

Integrated stages:

1. sandbox execution substrate
2. tool retrieval contract and retrieval client surface
3. prompt caching
4. task graph orchestration and session replay
5. benchmark and eval scaffold

## Canonical Execution Base

The canonical execution base for this branch is the rebased Stage 1 engine lane.

That matters because Stage 1 preserved the only robust live execution stack on the new baseline:

- `engine/src/agents/agentConfig.ts`
- `engine/src/agents/baseExecutor.ts`
- `engine/src/agents/codeWritingSkill.ts`
- the Stage 1 substrate modules

Later stages were layered on top of that execution path instead of replacing it with the thinner Stage 2 contract-only lane.

## Baseline

- branch: `codex/competitive-parity-integration`
- base contract spine: `5a5afd6`
- current integrated head: branch-local PR head

## What Landed

- cumulative contract convergence in:
  - `engine/src/runtime/competitiveParityContracts.ts`
  - `contracts/competitive-parity-foundations.v1.json`
- Stage 1 sandbox execution substrate
- Stage 2 retrieval client and retrieval contract fields
- Stage 3 prompt caching in the LLM layer
- Stage 4 orchestration routes, task graph, session event store, and replay
- Stage 5 benchmark/eval scaffold
- post-integration fixes clearing the inherited build debt in:
  - `engine/src/agents/codeWritingSkill.test.ts`
  - `engine/src/api/v1/runtimeRoutes.ts`
  - `engine/src/queue/worker.test.ts`

## Validation

- `npm run build`: passed
- targeted parity suites: passed
- `npm test`: passed
- cross-repo contract fixture check now matches the integrated PrismAI branch

## Reviewer Focus

- verify the preserved Stage 1 execution stack remains the real execution seat
- verify Stage 2 retrieval surfaces are additive and do not displace the Stage 1 execution path
- verify prompt-cache and orchestration layers compose cleanly with the Stage 1 execution substrate
- verify the integrated contract file contains the cumulative request/result, retrieval, orchestration, and benchmark vocabulary

# Competitive Parity Foundations

This branch adds Wave 1 contract seams only.

## Engine ownership

- orchestration-facing execution request/result contract
- task/evidence/verification/session record schemas
- pre-dispatch approval hook seam at the runtime route boundary

## Deferred

- full sandbox/container execution
- wide parallel orchestration
- benchmark harnesses
- tool retrieval/indexing beyond shared metadata

## PrismAI dependency boundary

- PrismAI owns in-process runtime semantics and tool metadata.
- The engine does not load PrismAI governance content locally.
- Runtime routes expose approval-needed and blocked-by-policy outcomes through the shared contract vocabulary only.

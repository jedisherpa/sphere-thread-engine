import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  benchmarkResultRecordSchema,
  COMPETITIVE_PARITY_SCHEMA_VERSION,
  createSessionEventRecord,
  createExecutionRequestEnvelope,
  createRuntimeQueryTrace,
  executionTraceEnvelopeSchema,
  toolRetrievalPlanRecordSchema,
  orchestrationSessionStatusSchema,
  runtimePreDispatchDecisionSchema,
  sessionSnapshotSchema,
  sessionEventRecordSchema
} from './competitiveParityContracts.js';

describe('competitiveParityContracts', () => {
  it('builds execution traces that satisfy the shared schema', () => {
    const trace = createRuntimeQueryTrace({
      subSphereId: 'sphere-1',
      query: 'status',
      providerId: 'qwen_local',
      outputText: 'ok'
    });

    const parsed = executionTraceEnvelopeSchema.parse(trace);
    expect(parsed.request.schemaVersion).toBe(COMPETITIVE_PARITY_SCHEMA_VERSION);
    expect(parsed.result.status).toBe('success');
    expect(parsed.request.networkPolicy).toBe('inherit');
    expect(parsed.result.filesystemPolicy).toBe('inherit');
    expect(parsed.result.output).toMatchObject({
      providerId: 'qwen_local',
      outputText: 'ok'
    });
  });

  it('parses the approval decision seam and fixture contract', () => {
    const decision = runtimePreDispatchDecisionSchema.parse({
      outcome: 'approval_required',
      approvalStatus: 'pending',
      code: 'HUMAN_APPROVAL_REQUIRED',
      message: 'needs review',
      evidence: []
    });
    expect(decision.outcome).toBe('approval_required');

    const fixturePath = path.resolve(
      process.cwd(),
      '../contracts/competitive-parity-foundations.v1.json'
    );
    const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
    expect(fixture.schemaVersion).toBe(COMPETITIVE_PARITY_SCHEMA_VERSION);
    expect(fixture.approvalHookOutcomes).toEqual(['allow', 'approval_required', 'blocked']);
    expect(fixture.retrievalContractFields).toEqual([
      'query',
      'threshold',
      'candidates',
      'sourceKind',
      'score',
      'reasoning',
      'freshnessSensitive',
      'sources'
    ]);
    expect(fixture.orchestrationNodeKinds).toEqual(['skill', 'aggregate', 'verify']);
    expect(fixture.orchestrationNodeStatuses).toEqual([
      'pending',
      'ready',
      'running',
      'waiting_approval',
      'blocked',
      'failed',
      'completed'
    ]);
    expect(fixture.benchmarkResultFields[0]).toBe('benchmarkId');
  });

  it('round-trips session event primitives', () => {
    const event = createSessionEventRecord({
      sessionId: 'session-1',
      eventIndex: 1,
      eventType: 'task_started',
      payload: createExecutionRequestEnvelope({
        operation: 'runtime.sub_sphere_query',
        payload: { query: 'status' }
      })
    });
    expect(event.payload).toMatchObject({
      schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION
    });
  });

  it('allows additive isolation result fields in the shared contract', () => {
    const trace = executionTraceEnvelopeSchema.parse({
      request: createExecutionRequestEnvelope({
        operation: 'runtime.sub_sphere_query',
        payload: { query: 'status' },
        isolation: 'sandbox_preferred',
        networkPolicy: 'disabled',
        filesystemPolicy: 'readonly'
      }),
      result: {
        schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
        status: 'success',
        approvalStatus: 'not_required',
        actualIsolation: 'in_process',
        networkPolicy: 'disabled',
        filesystemPolicy: 'readonly',
        degraded: true,
        degradationReason: 'sandbox_local unavailable; fell back to in_process',
        evidence: [],
        artifacts: []
      }
    });
    expect(trace.result.degraded).toBe(true);
    expect(trace.result.actualIsolation).toBe('in_process');
  });

  it('parses retrieval plans with cached web source attribution', () => {
    const plan = toolRetrievalPlanRecordSchema.parse({
      query: 'installer runtime debugging',
      threshold: 0.2,
      candidates: [
        {
          toolId: 'cached_web_result',
          displayName: 'Cached Web Result',
          sourceKind: 'cached_web',
          score: 0.88,
          reasoning: 'matched attributed cached research',
          freshnessSensitive: true,
          sources: [
            {
              title: 'Runtime setup notes',
              url: 'https://example.com/runtime-setup'
            }
          ]
        }
      ]
    });

    expect(plan.candidates[0]).toMatchObject({
      sourceKind: 'cached_web',
      freshnessSensitive: true
    });
  });

  it('parses orchestration session summaries and snapshots', () => {
    const session = {
      schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
      sessionId: 'session-1',
      traceId: 'trace-1',
      rootNodeId: 'verify-plan',
      eventLogPath: '/tmp/session-1.ndjson',
      snapshotPath: '/tmp/session-1.json'
    };
    const snapshot = sessionSnapshotSchema.parse({
      schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
      session,
      nodes: [
        {
          nodeId: 'verify-plan',
          title: 'Verify plan',
          status: 'completed'
        }
      ],
      subtasks: [
        {
          subtaskId: 'subtask-1',
          nodeId: 'verify-plan',
          description: 'Validate aggregate output',
          status: 'completed'
        }
      ],
      latestEventIndex: 4,
      activeNodeIds: [],
      completedNodeIds: ['verify-plan'],
      blockedNodeIds: [],
      failedNodeIds: [],
      updatedAt: new Date().toISOString()
    });
    expect(snapshot.session.sessionId).toBe('session-1');

    const summary = orchestrationSessionStatusSchema.parse({
      sessionId: 'session-1',
      traceId: 'trace-1',
      rootNodeId: 'verify-plan',
      status: 'completed',
      totalNodes: 1,
      completedNodes: 1,
      blockedNodes: 0,
      failedNodes: 0,
      activeNodeIds: [],
      latestEventType: 'session_completed',
      snapshotPath: '/tmp/session-1.json',
      updatedAt: new Date().toISOString()
    });
    expect(summary.status).toBe('completed');
  });

  it('parses benchmark result primitives', () => {
    const result = benchmarkResultRecordSchema.parse({
      schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
      benchmarkId: 'retrieval-smoke',
      scenarioId: 'local-tool-match',
      suite: 'competitive-parity',
      repo: 'engine',
      branch: 'codex/competitive-parity-benchmarks',
      commit: 'deadbeef',
      status: 'passed',
      metrics: { fixtureLoaded: true },
      artifacts: [],
      startedAt: '2026-04-12T12:00:00Z',
      finishedAt: '2026-04-12T12:00:01Z',
      expectedSummary: 'top1 match',
      observedSummary: 'top1 match',
      timestamp: '2026-04-12T12:00:01Z'
    });
    expect(result.benchmarkId).toBe('retrieval-smoke');
    expect(result.status).toBe('passed');
  });
});

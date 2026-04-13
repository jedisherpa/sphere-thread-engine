import { describe, expect, it } from 'vitest';
import { replaySessionStatus } from './sessionReplay.js';

describe('sessionReplay', () => {
  it('reconstructs completed session status from snapshot and events', () => {
    const summary = replaySessionStatus({
      session: {
        schemaVersion: 'competitive-parity-foundations.v1',
        sessionId: 'session-1',
        traceId: 'trace-1',
        rootNodeId: 'verify-plan',
        eventLogPath: '/tmp/session-1.ndjson',
        snapshotPath: '/tmp/session-1.json'
      },
      snapshot: {
        schemaVersion: 'competitive-parity-foundations.v1',
        session: {
          schemaVersion: 'competitive-parity-foundations.v1',
          sessionId: 'session-1',
          traceId: 'trace-1',
          rootNodeId: 'verify-plan',
          eventLogPath: '/tmp/session-1.ndjson',
          snapshotPath: '/tmp/session-1.json'
        },
        nodes: [
          { nodeId: 'one', title: 'One', status: 'completed' },
          { nodeId: 'two', title: 'Two', status: 'completed' }
        ],
        subtasks: [],
        latestEventIndex: 3,
        activeNodeIds: [],
        completedNodeIds: ['one', 'two'],
        blockedNodeIds: [],
        failedNodeIds: [],
        updatedAt: new Date().toISOString()
      },
      events: [
        {
          schemaVersion: 'competitive-parity-foundations.v1',
          sessionId: 'session-1',
          eventIndex: 1,
          eventType: 'session_created',
          payload: {}
        },
        {
          schemaVersion: 'competitive-parity-foundations.v1',
          sessionId: 'session-1',
          eventIndex: 2,
          eventType: 'session_completed',
          payload: {}
        }
      ]
    });
    expect(summary.status).toBe('completed');
    expect(summary.totalNodes).toBe(2);
  });
});

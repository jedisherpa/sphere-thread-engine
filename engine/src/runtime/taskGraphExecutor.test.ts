import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TaskGraphStore } from './taskGraphStore.js';
import { SessionEventStore } from './sessionEventStore.js';
import { TaskGraphExecutor } from './taskGraphExecutor.js';
import { createPlanningTaskGraph } from './taskGraphPlanner.js';
import { replaySessionStatus } from './sessionReplay.js';

describe('taskGraphExecutor', () => {
  it('executes a bounded planning graph and persists replayable state', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'parity-executor-'));
    const taskGraphStore = new TaskGraphStore(dir);
    const sessionEventStore = new SessionEventStore(dir);
    const executor = new TaskGraphExecutor({
      taskGraphStore,
      sessionEventStore,
      maxConcurrency: 2,
      runSkillNode: async ({ nodeId }) => ({
        schemaVersion: 'competitive-parity-foundations.v1',
        status: 'success',
        approvalStatus: 'not_required',
        output: {
          summary: `completed ${nodeId}`
        },
        artifacts: [],
        evidence: []
      })
    });

    const graph = createPlanningTaskGraph({
      objective: 'Ship orchestration route'
    });
    const result = await executor.execute(graph);
    const events = await sessionEventStore.read(result.session.sessionId);
    const summary = replaySessionStatus({
      session: result.session,
      snapshot: result.snapshot,
      events
    });

    expect(summary.status).toBe('completed');
    expect(summary.completedNodes).toBe(4);
    expect(events.some((event) => event.eventType === 'session_completed')).toBe(true);
  });
});

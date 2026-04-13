import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TaskGraphStore } from './taskGraphStore.js';

describe('taskGraphStore', () => {
  it('persists and loads session metadata', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'parity-task-store-'));
    const store = new TaskGraphStore(dir);
    const session = store.createSessionRecord({
      sessionId: 'session-1',
      traceId: 'trace-1',
      rootNodeId: 'root',
      eventLogPath: '/tmp/session-1.ndjson'
    });
    await store.saveSession(session);

    const restored = await store.loadSession('session-1');
    expect(restored.rootNodeId).toBe('root');
  });
});

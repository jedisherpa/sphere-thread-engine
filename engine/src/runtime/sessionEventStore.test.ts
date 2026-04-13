import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SessionEventStore } from './sessionEventStore.js';

describe('sessionEventStore', () => {
  it('appends and reads session events', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'parity-session-events-'));
    const store = new SessionEventStore(dir);
    await store.append({
      sessionId: 'session-1',
      eventIndex: 1,
      eventType: 'session_created',
      payload: { rootNodeId: 'root' }
    });
    await store.append({
      sessionId: 'session-1',
      eventIndex: 2,
      eventType: 'node_completed',
      payload: { nodeId: 'root' }
    });

    const events = await store.read('session-1');
    expect(events).toHaveLength(2);
    expect(events[1].eventType).toBe('node_completed');
  });
});

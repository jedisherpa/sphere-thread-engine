import os from 'node:os';
import path from 'node:path';
import { mkdtemp } from 'node:fs/promises';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createOrchestrationRoutes } from './orchestrationRoutes.js';

describe('orchestrationRoutes', () => {
  it('creates a planning session and returns orchestration status', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'parity-orchestration-routes-'));
    const app = express();
    app.use(express.json());
    app.use(createOrchestrationRoutes({ dataDir: dir }));

    const created = await request(app).post('/api/v1/orchestration/sessions').send({
      objective: 'Launch Stage 4'
    });
    expect(created.status).toBe(201);
    expect(created.body.summary.status).toBe('completed');

    const fetched = await request(app).get(
      `/api/v1/orchestration/sessions/${created.body.session.sessionId as string}`
    );
    expect(fetched.status).toBe(200);
    expect(fetched.body.summary.rootNodeId).toBe('verify-plan');
  });
});

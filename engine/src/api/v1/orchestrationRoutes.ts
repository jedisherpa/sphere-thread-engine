import os from 'node:os';
import path from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import { sendApiError } from '../../lib/apiError.js';
import { createAgentConfig } from '../../agents/agentConfig.js';
import { createProjectPlanningSkill, type ProjectPlanningInput } from '../../agents/projectPlanningSkill.js';
import { SkillRuntime } from '../../agents/skillRuntime.js';
import { TaskGraphStore } from '../../runtime/taskGraphStore.js';
import { SessionEventStore } from '../../runtime/sessionEventStore.js';
import { createPlanningTaskGraph } from '../../runtime/taskGraphPlanner.js';
import { TaskGraphExecutor } from '../../runtime/taskGraphExecutor.js';
import { replaySessionStatus } from '../../runtime/sessionReplay.js';
import { createExecutionResultEnvelope } from '../../runtime/competitiveParityContracts.js';

const createSessionSchema = z.object({
  objective: z.string().trim().min(1),
  constraints: z.array(z.string()).optional(),
  deliverables: z.array(z.string()).optional(),
  contextNotes: z.string().trim().optional()
});

type OrchestrationRouteOptions = {
  dataDir?: string;
  skillRuntime?: SkillRuntime;
};

function defaultDataDir(): string {
  return path.join(os.tmpdir(), 'competitive-parity-orchestration');
}

function buildSkillRuntime(): SkillRuntime {
  const runtime = new SkillRuntime();
  const config = createAgentConfig({
    agentId: 'parity-stage4-planner',
    skillId: 'project_planning',
    skillKind: 'project_planning',
    displayName: 'Project Planning'
  });
  const planningSkill = createProjectPlanningSkill({
    config
  });
  runtime.registerSkill({
    skillId: 'project_planning',
    displayName: 'Project Planning',
    config,
    run: (input, context) => planningSkill.execute(input as ProjectPlanningInput, context)
  });
  return runtime;
}

export function createOrchestrationRoutes(options: OrchestrationRouteOptions = {}): Router {
  const router = Router();
  const dataDir = options.dataDir ?? defaultDataDir();
  const skillRuntime = options.skillRuntime ?? buildSkillRuntime();
  const taskGraphStore = new TaskGraphStore(dataDir);
  const sessionEventStore = new SessionEventStore(dataDir);
  const executor = new TaskGraphExecutor({
    taskGraphStore,
    sessionEventStore,
    runSkillNode: async ({ skillId, payload, sessionId, nodeId, traceId }) => {
      const run = await skillRuntime.runSkill({
        skillId,
        input: payload,
        traceId,
        metadata: {
          sessionId,
          nodeId
        }
      });
      if (run.result.status === 'success') {
        return createExecutionResultEnvelope({
          output: run.result.output,
          evidence: []
        });
      }
      return createExecutionResultEnvelope({
        status: run.result.status === 'blocked' ? 'blocked' : 'error',
        errorCode: 'orchestration_skill_failed',
        errorMessage: run.result.status === 'success' ? undefined : run.result.message,
        evidence: []
      });
    }
  });

  router.post('/api/v1/orchestration/sessions', async (req, res) => {
    const parsed = createSessionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      sendApiError(res, 400, 'INVALID_ORCHESTRATION_REQUEST', 'Invalid orchestration request.', {
        issues: parsed.error.issues
      });
      return;
    }

    try {
      const graph = createPlanningTaskGraph(parsed.data);
      const result = await executor.execute(graph);
      const events = await sessionEventStore.read(result.session.sessionId);
      const summary = replaySessionStatus({
        session: result.session,
        snapshot: result.snapshot,
        events
      });
      res.status(201).json({
        session: result.session,
        summary
      });
    } catch (error) {
      sendApiError(res, 500, 'ORCHESTRATION_CREATE_FAILED', 'Failed to create orchestration session.', {
        message: error instanceof Error ? error.message : String(error)
      });
    }
  });

  router.get('/api/v1/orchestration/sessions/:sessionId', async (req, res) => {
    try {
      const session = await taskGraphStore.loadSession(req.params.sessionId);
      const snapshot = await taskGraphStore.loadSnapshot(req.params.sessionId);
      const events = await sessionEventStore.read(req.params.sessionId);
      const summary = replaySessionStatus({
        session,
        snapshot,
        events
      });
      res.status(200).json({
        session,
        summary
      });
    } catch (error) {
      sendApiError(res, 404, 'ORCHESTRATION_SESSION_NOT_FOUND', 'Orchestration session not found.', {
        message: error instanceof Error ? error.message : String(error)
      });
    }
  });

  return router;
}

import os from 'node:os';
import path from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import { sendApiError } from '../../lib/apiError.js';
import { createAgentConfig } from '../../agents/agentConfig.js';
import {
  createBaseExecutor,
  type AgentExecutionResult
} from '../../agents/baseExecutor.js';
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

const planningSkillInputSchema = createSessionSchema.extend({
  horizonDays: z.number().int().positive().optional(),
  maxMilestones: z.number().int().positive().optional()
});

type PlanningSkillInput = z.infer<typeof planningSkillInputSchema>;

type PlanningSkillOutput = {
  objective: string;
  horizonDays: number;
  summary: string;
  milestones: Array<{
    milestoneId: string;
    title: string;
    description: string;
    targetDay: number;
    dependencies: string[];
  }>;
  nextActions: string[];
};

type OrchestrationSkillRuntime = {
  runSkill(params: {
    skillId: string;
    input: unknown;
    traceId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<{
    result: AgentExecutionResult<PlanningSkillOutput>;
  }>;
};

type OrchestrationRouteOptions = {
  dataDir?: string;
  skillRuntime?: OrchestrationSkillRuntime;
};

function defaultDataDir(): string {
  return path.join(os.tmpdir(), 'competitive-parity-orchestration');
}

function buildPlanningOutput(input: PlanningSkillInput): PlanningSkillOutput {
  const horizonDays = input.horizonDays ?? 21;
  const maxMilestones = Math.max(2, Math.min(input.maxMilestones ?? 4, 6));
  const step = Math.max(1, Math.floor(horizonDays / maxMilestones));
  const titles = [
    'Analyze objective',
    'Draft structure',
    'Integrate execution path',
    'Verify rollout'
  ].slice(0, maxMilestones);

  return {
    objective: input.objective,
    horizonDays,
    summary: `Planning scaffold for ${input.objective}`,
    milestones: titles.map((title, index) => ({
      milestoneId: `m${index + 1}`,
      title,
      description: `${title} for ${input.objective}`,
      targetDay: Math.min(horizonDays, (index + 1) * step),
      dependencies: index === 0 ? [] : [`m${index}`]
    })),
    nextActions: [
      'Confirm objective boundaries.',
      'Run the next execution step against the canonical substrate.'
    ]
  };
}

function buildSkillRuntime(): OrchestrationSkillRuntime {
  const config = createAgentConfig({
    agentId: 'parity-stage4-planner',
    skillId: 'project_planning',
    skillKind: 'project_planning',
    displayName: 'Project Planning'
  });

  const executor = createBaseExecutor<PlanningSkillInput, PlanningSkillOutput>({
    validate: async ({ input }) => {
      const parsed = planningSkillInputSchema.safeParse(input);
      if (!parsed.success) {
        return {
          allowed: false,
          code: 'PROJECT_PLAN_INPUT_INVALID',
          message: 'Invalid project planning input.'
        };
      }
      return { allowed: true };
    },
    execute: async ({ input }) => {
      const parsed = planningSkillInputSchema.parse(input);
      return buildPlanningOutput(parsed);
    }
  });

  return {
    runSkill: async ({ skillId, input, traceId, metadata }) => ({
      result: await executor.execute({
        config,
        intent: `skill.${skillId}.run`,
        input: input as PlanningSkillInput,
        traceId,
        metadata
      })
    })
  };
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
        errorMessage: run.result.message,
        evidence: []
      });
    }
  });

  router.post('/api/v1/orchestration/sessions', async (req, res) => {
    const parsed = createSessionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      sendApiError(req, res, 400, 'INVALID_ORCHESTRATION_REQUEST', 'Invalid orchestration request.', false, {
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
      sendApiError(req, res, 500, 'ORCHESTRATION_CREATE_FAILED', 'Failed to create orchestration session.', false, {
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
      sendApiError(req, res, 404, 'ORCHESTRATION_SESSION_NOT_FOUND', 'Orchestration session not found.', false, {
        message: error instanceof Error ? error.message : String(error)
      });
    }
  });

  return router;
}

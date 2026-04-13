import { randomUUID } from 'node:crypto';
import { type OrchestrationNodeKind } from './competitiveParityContracts.js';

export type PlannedTaskNode = {
  nodeId: string;
  title: string;
  kind: OrchestrationNodeKind;
  dependsOn: string[];
  skillId?: string;
  payload?: Record<string, unknown>;
};

export type PlannedTaskGraph = {
  sessionId: string;
  traceId: string;
  rootNodeId: string;
  nodes: PlannedTaskNode[];
};

export type PlanningFlowInput = {
  objective: string;
  constraints?: string[];
  deliverables?: string[];
  contextNotes?: string;
};

export function createPlanningTaskGraph(input: PlanningFlowInput): PlannedTaskGraph {
  const sessionId = randomUUID();
  const traceId = randomUUID();
  const analysisNodeId = 'analyze-objective';
  const structureNodeId = 'draft-structure';
  const aggregateNodeId = 'aggregate-plan';
  const verifyNodeId = 'verify-plan';

  return {
    sessionId,
    traceId,
    rootNodeId: verifyNodeId,
    nodes: [
      {
        nodeId: analysisNodeId,
        title: 'Analyze objective',
        kind: 'skill',
        dependsOn: [],
        skillId: 'project_planning',
        payload: {
          objective: input.objective,
          constraints: input.constraints ?? [],
          deliverables: input.deliverables ?? [],
          contextNotes: input.contextNotes,
          horizonDays: 21,
          maxMilestones: 4
        }
      },
      {
        nodeId: structureNodeId,
        title: 'Draft delivery structure',
        kind: 'skill',
        dependsOn: [],
        skillId: 'project_planning',
        payload: {
          objective: `${input.objective} delivery structure`,
          constraints: input.constraints ?? [],
          deliverables: input.deliverables ?? [],
          contextNotes: input.contextNotes,
          horizonDays: 14,
          maxMilestones: 3
        }
      },
      {
        nodeId: aggregateNodeId,
        title: 'Aggregate plan outputs',
        kind: 'aggregate',
        dependsOn: [analysisNodeId, structureNodeId]
      },
      {
        nodeId: verifyNodeId,
        title: 'Verify aggregate completeness',
        kind: 'verify',
        dependsOn: [aggregateNodeId]
      }
    ]
  };
}

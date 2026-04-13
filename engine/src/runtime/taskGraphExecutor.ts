import {
  createExecutionResultEnvelope,
  sessionSnapshotSchema,
  type ExecutionResultEnvelope,
  type ResumableSessionRecord,
  type SessionSnapshotRecord,
  type VerificationOutcomeRecord
} from './competitiveParityContracts.js';
import { aggregateNodeResults } from './aggregation.js';
import { type PlannedTaskGraph, type PlannedTaskNode } from './taskGraphPlanner.js';
import { TaskGraphStore } from './taskGraphStore.js';
import { SessionEventStore } from './sessionEventStore.js';
import { runVerification } from './verificationRunner.js';

export type SkillNodeRunner = (input: {
  skillId: string;
  payload: Record<string, unknown>;
  sessionId: string;
  nodeId: string;
  traceId: string;
}) => Promise<ExecutionResultEnvelope>;

export class TaskGraphExecutor {
  constructor(
    private readonly deps: {
      taskGraphStore: TaskGraphStore;
      sessionEventStore: SessionEventStore;
      runSkillNode: SkillNodeRunner;
      maxConcurrency?: number;
      nowIso?: () => string;
    }
  ) {}

  async execute(graph: PlannedTaskGraph): Promise<{
    session: ResumableSessionRecord;
    snapshot: SessionSnapshotRecord;
    verification?: VerificationOutcomeRecord;
    nodeResults: Map<string, ExecutionResultEnvelope>;
  }> {
    const eventLogPath = this.deps.sessionEventStore.eventLogPath(graph.sessionId);
    const session = this.deps.taskGraphStore.createSessionRecord({
      sessionId: graph.sessionId,
      traceId: graph.traceId,
      rootNodeId: graph.rootNodeId,
      eventLogPath
    });
    await this.deps.taskGraphStore.saveSession(session);

    const nodeRecords = new Map(
      graph.nodes.map((node) => [
        node.nodeId,
        {
          nodeId: node.nodeId,
          title: node.title,
          status: 'pending',
          parentNodeId: undefined as string | undefined
        }
      ])
    );
    const nodeResults = new Map<string, ExecutionResultEnvelope>();
    let verification: VerificationOutcomeRecord | undefined;
    let eventIndex = 0;

    const appendEvent = async (eventType: string, payload: unknown) => {
      eventIndex += 1;
      await this.deps.sessionEventStore.append({
        sessionId: graph.sessionId,
        eventIndex,
        eventType,
        payload
      });
    };

    const persistSnapshot = async () => {
      const nodes = [...nodeRecords.values()];
      const snapshot = sessionSnapshotSchema.parse({
        schemaVersion: session.schemaVersion,
        session,
        nodes,
        subtasks: graph.nodes
          .filter((node) => node.kind === 'skill')
          .map((node) => ({
            subtaskId: `${node.nodeId}-subtask`,
            nodeId: node.nodeId,
            description: node.title,
            status: nodeRecords.get(node.nodeId)?.status ?? 'pending'
          })),
        latestEventIndex: eventIndex,
        verification,
        activeNodeIds: nodes
          .filter((node) => node.status === 'ready' || node.status === 'running')
          .map((node) => node.nodeId),
        completedNodeIds: nodes.filter((node) => node.status === 'completed').map((node) => node.nodeId),
        blockedNodeIds: nodes.filter((node) => node.status === 'blocked').map((node) => node.nodeId),
        failedNodeIds: nodes.filter((node) => node.status === 'failed').map((node) => node.nodeId),
        updatedAt: (this.deps.nowIso ?? (() => new Date().toISOString()))()
      });
      await this.deps.taskGraphStore.saveSnapshot(snapshot);
      return snapshot;
    };

    await appendEvent('session_created', {
      traceId: graph.traceId,
      rootNodeId: graph.rootNodeId
    });
    await persistSnapshot();

    const maxConcurrency = Math.max(1, this.deps.maxConcurrency ?? 2);
    const completedNodeIds = new Set<string>();

    while (completedNodeIds.size < graph.nodes.length) {
      const readyNodes = graph.nodes.filter((node) => {
        const record = nodeRecords.get(node.nodeId);
        if (!record || record.status !== 'pending') {
          return false;
        }
        return node.dependsOn.every((dep) => completedNodeIds.has(dep));
      });

      if (readyNodes.length === 0) {
        break;
      }

      for (let index = 0; index < readyNodes.length; index += maxConcurrency) {
        const batch = readyNodes.slice(index, index + maxConcurrency);
        await Promise.all(batch.map((node) => this.runNode(node, graph, session, nodeRecords, nodeResults, appendEvent).then((result) => {
          if (result.verification) {
            verification = result.verification;
          }
          completedNodeIds.add(node.nodeId);
        })));
        await persistSnapshot();
      }
    }

    await appendEvent('session_completed', {
      completedNodeIds: [...completedNodeIds]
    });
    const snapshot = await persistSnapshot();
    return {
      session,
      snapshot,
      verification,
      nodeResults
    };
  }

  private async runNode(
    node: PlannedTaskNode,
    graph: PlannedTaskGraph,
    session: ResumableSessionRecord,
    nodeRecords: Map<string, { nodeId: string; title: string; status: string; parentNodeId?: string }>,
    nodeResults: Map<string, ExecutionResultEnvelope>,
    appendEvent: (eventType: string, payload: unknown) => Promise<void>
  ): Promise<{ verification?: VerificationOutcomeRecord }> {
    nodeRecords.get(node.nodeId)!.status = 'running';
    await appendEvent('node_started', { nodeId: node.nodeId, kind: node.kind });

    let result: ExecutionResultEnvelope;
    let verification: VerificationOutcomeRecord | undefined;
    if (node.kind === 'skill') {
      result = await this.deps.runSkillNode({
        skillId: node.skillId ?? 'project_planning',
        payload: node.payload ?? {},
        sessionId: session.sessionId,
        nodeId: node.nodeId,
        traceId: graph.traceId
      });
    } else if (node.kind === 'aggregate') {
      const aggregate = aggregateNodeResults({
        nodeIds: node.dependsOn,
        results: nodeResults
      });
      result = createExecutionResultEnvelope({
        output: {
          summary: aggregate.summary
        },
        evidence: aggregate.evidence
      });
    } else {
      const aggregateResult = nodeResults.get(node.dependsOn[0]);
      verification = runVerification({
        aggregatedSummary:
          typeof aggregateResult?.output === 'object' &&
          aggregateResult?.output &&
          'summary' in aggregateResult.output
            ? String((aggregateResult.output as { summary?: unknown }).summary ?? '')
            : '',
        expectedNodeCount: graph.nodes.filter((graphNode) => graphNode.kind === 'skill').length,
        completedNodeCount: graph.nodes
          .filter((graphNode) => graphNode.kind === 'skill')
          .filter((graphNode) => nodeResults.get(graphNode.nodeId)?.status === 'success').length
      });
      result = createExecutionResultEnvelope({
        output: {
          summary: verification.summary
        },
        verification
      });
    }

    nodeResults.set(node.nodeId, result);
    nodeRecords.get(node.nodeId)!.status =
      result.status === 'approval_required'
        ? 'waiting_approval'
        : result.status === 'blocked'
          ? 'blocked'
          : result.status === 'error'
            ? 'failed'
            : 'completed';

    await appendEvent('node_completed', {
      nodeId: node.nodeId,
      status: nodeRecords.get(node.nodeId)!.status
    });

    return { verification };
  }
}

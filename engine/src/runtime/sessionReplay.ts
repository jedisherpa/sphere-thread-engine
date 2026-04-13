import {
  orchestrationSessionStatusSchema,
  type ExecutionResultEnvelope,
  type ResumableSessionRecord,
  type SessionEventRecord,
  type SessionSnapshotRecord
} from './competitiveParityContracts.js';

export function replaySessionStatus(input: {
  session: ResumableSessionRecord;
  snapshot?: SessionSnapshotRecord;
  events: SessionEventRecord[];
}): ReturnType<typeof orchestrationSessionStatusSchema.parse> {
  const snapshot = input.snapshot;
  const latestEventType = input.events.at(-1)?.eventType;
  const nodes = snapshot?.nodes ?? [];
  const activeNodeIds =
    snapshot?.activeNodeIds ??
    nodes.filter((node) => node.status === 'running' || node.status === 'ready').map((node) => node.nodeId);
  const completedNodes = nodes.filter((node) => node.status === 'completed').length;
  const blockedNodes = nodes.filter((node) => node.status === 'blocked').length;
  const failedNodes = nodes.filter((node) => node.status === 'failed').length;
  const status =
    blockedNodes > 0
      ? 'blocked'
      : failedNodes > 0
        ? 'failed'
        : activeNodeIds.length > 0
          ? 'running'
          : completedNodes === nodes.length && nodes.length > 0
            ? 'completed'
            : 'pending';

  return orchestrationSessionStatusSchema.parse({
    sessionId: input.session.sessionId,
    traceId: input.session.traceId,
    rootNodeId: input.session.rootNodeId,
    status,
    totalNodes: nodes.length,
    completedNodes,
    blockedNodes,
    failedNodes,
    activeNodeIds,
    latestEventType,
    snapshotPath: input.session.snapshotPath,
    updatedAt: snapshot?.updatedAt ?? new Date().toISOString()
  });
}

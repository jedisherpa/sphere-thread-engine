import { z } from 'zod';

export const COMPETITIVE_PARITY_SCHEMA_VERSION = 'competitive-parity-foundations.v1' as const;

export const executionIsolationSchema = z.enum([
  'in_process',
  'sandbox_preferred',
  'sandbox_required'
]);
export type ExecutionIsolationLevel = z.infer<typeof executionIsolationSchema>;

export const executionNetworkPolicySchema = z.enum(['inherit', 'disabled']);
export type ExecutionNetworkPolicy = z.infer<typeof executionNetworkPolicySchema>;

export const executionFilesystemPolicySchema = z.enum([
  'inherit',
  'readonly',
  'workspace_write'
]);
export type ExecutionFilesystemPolicy = z.infer<typeof executionFilesystemPolicySchema>;

export const approvalRequirementSchema = z.enum(['none', 'human_review', 'policy_check']);
export type ApprovalRequirement = z.infer<typeof approvalRequirementSchema>;

export const approvalStatusSchema = z.enum([
  'not_required',
  'approved',
  'pending',
  'denied',
  'blocked_by_policy'
]);
export type ApprovalStatus = z.infer<typeof approvalStatusSchema>;

export const verificationStatusSchema = z.enum([
  'not_run',
  'passed',
  'failed',
  'budget_exhausted'
]);
export type VerificationStatus = z.infer<typeof verificationStatusSchema>;

export const executionStatusSchema = z.enum(['success', 'approval_required', 'blocked', 'error']);
export type ExecutionStatus = z.infer<typeof executionStatusSchema>;

export const benchmarkStatusSchema = z.enum(['passed', 'failed', 'error']);
export type BenchmarkStatus = z.infer<typeof benchmarkStatusSchema>;

export const executionRequestEnvelopeSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  operation: z.string().trim().min(1),
  traceId: z.string().trim().min(1).optional(),
  subSphereId: z.string().trim().min(1).optional(),
  payload: z.unknown().default({}),
  isolation: executionIsolationSchema.default('in_process'),
  networkPolicy: executionNetworkPolicySchema.default('inherit'),
  filesystemPolicy: executionFilesystemPolicySchema.default('inherit'),
  approvalRequirement: approvalRequirementSchema.default('none')
});
export type ExecutionRequestEnvelope = z.infer<typeof executionRequestEnvelopeSchema>;

export const executionArtifactReferenceSchema = z.object({
  artifactId: z.string().trim().min(1),
  kind: z.string().trim().min(1),
  path: z.string().trim().min(1).optional(),
  mediaType: z.string().trim().min(1).optional(),
  digest: z.string().trim().min(1).optional()
});
export type ExecutionArtifactReference = z.infer<typeof executionArtifactReferenceSchema>;

export const executionEvidenceRecordSchema = z.object({
  evidenceId: z.string().trim().min(1),
  kind: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  details: z.unknown().default({}),
  artifacts: z.array(executionArtifactReferenceSchema).default([]),
  cacheStatus: z.enum(['hit', 'miss', 'bypassed']).optional(),
  cacheKeyDigest: z.string().trim().min(1).optional(),
  cacheReason: z.string().trim().min(1).optional(),
  cacheCreatedAt: z.string().trim().min(1).optional()
});
export type ExecutionEvidenceRecord = z.infer<typeof executionEvidenceRecordSchema>;

export const verificationOutcomeRecordSchema = z.object({
  status: verificationStatusSchema.default('not_run'),
  verifier: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  details: z.unknown().default({})
});
export type VerificationOutcomeRecord = z.infer<typeof verificationOutcomeRecordSchema>;

export const retrievedCandidateSourceKindSchema = z.enum([
  'local_tool',
  'mcp_tool',
  'cached_web'
]);
export type RetrievedCandidateSourceKind = z.infer<typeof retrievedCandidateSourceKindSchema>;

export const cachedWebSourceRecordSchema = z.object({
  title: z.string().trim().min(1),
  url: z.string().trim().min(1)
});
export type CachedWebSourceRecord = z.infer<typeof cachedWebSourceRecordSchema>;

export const retrievedToolCandidateRecordSchema = z.object({
  toolId: z.string().trim().min(1),
  displayName: z.string().trim().min(1),
  sourceKind: retrievedCandidateSourceKindSchema.default('local_tool'),
  score: z.number(),
  reasoning: z.string().trim().min(1),
  inputSchema: z.unknown().optional(),
  executionPolicy: z.unknown().optional(),
  freshnessSensitive: z.boolean().default(false),
  sources: z.array(cachedWebSourceRecordSchema).default([])
});
export type RetrievedToolCandidateRecord = z.infer<typeof retrievedToolCandidateRecordSchema>;

export const toolRetrievalPlanRecordSchema = z.object({
  query: z.string().trim().min(1),
  threshold: z.number(),
  candidates: z.array(retrievedToolCandidateRecordSchema).default([])
});
export type ToolRetrievalPlanRecord = z.infer<typeof toolRetrievalPlanRecordSchema>;

export const executionResultEnvelopeSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  status: executionStatusSchema.default('success'),
  approvalStatus: approvalStatusSchema.default('not_required'),
  actualIsolation: executionIsolationSchema.optional(),
  networkPolicy: executionNetworkPolicySchema.default('inherit'),
  filesystemPolicy: executionFilesystemPolicySchema.default('inherit'),
  degraded: z.boolean().default(false),
  degradationReason: z.string().trim().min(1).optional(),
  output: z.unknown().optional(),
  errorCode: z.string().trim().min(1).optional(),
  errorMessage: z.string().trim().min(1).optional(),
  artifacts: z.array(executionArtifactReferenceSchema).default([]),
  evidence: z.array(executionEvidenceRecordSchema).default([]),
  verification: verificationOutcomeRecordSchema.optional()
});
export type ExecutionResultEnvelope = z.infer<typeof executionResultEnvelopeSchema>;

export const executionTraceEnvelopeSchema = z.object({
  request: executionRequestEnvelopeSchema,
  result: executionResultEnvelopeSchema
});
export type ExecutionTraceEnvelope = z.infer<typeof executionTraceEnvelopeSchema>;

export const taskGraphNodeRecordSchema = z.object({
  nodeId: z.string().trim().min(1),
  title: z.string().trim().min(1),
  status: z.string().trim().min(1),
  parentNodeId: z.string().trim().min(1).optional()
});
export type TaskGraphNodeRecord = z.infer<typeof taskGraphNodeRecordSchema>;

export const subtaskRecordSchema = z.object({
  subtaskId: z.string().trim().min(1),
  nodeId: z.string().trim().min(1),
  description: z.string().trim().min(1),
  status: z.string().trim().min(1)
});
export type SubtaskRecord = z.infer<typeof subtaskRecordSchema>;

export const sessionEventRecordSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  sessionId: z.string().trim().min(1),
  eventIndex: z.number().int().nonnegative(),
  eventType: z.string().trim().min(1),
  payload: z.unknown().default({})
});
export type SessionEventRecord = z.infer<typeof sessionEventRecordSchema>;

export const resumableSessionRecordSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  sessionId: z.string().trim().min(1),
  traceId: z.string().trim().min(1),
  rootNodeId: z.string().trim().min(1),
  eventLogPath: z.string().trim().min(1),
  snapshotPath: z.string().trim().min(1).optional()
});
export type ResumableSessionRecord = z.infer<typeof resumableSessionRecordSchema>;

export const orchestrationNodeKindSchema = z.enum(['skill', 'aggregate', 'verify']);
export type OrchestrationNodeKind = z.infer<typeof orchestrationNodeKindSchema>;

export const orchestrationNodeStatusSchema = z.enum([
  'pending',
  'ready',
  'running',
  'waiting_approval',
  'blocked',
  'failed',
  'completed'
]);
export type OrchestrationNodeStatus = z.infer<typeof orchestrationNodeStatusSchema>;

export const orchestrationSessionStatusSchema = z.object({
  sessionId: z.string().trim().min(1),
  traceId: z.string().trim().min(1),
  rootNodeId: z.string().trim().min(1),
  status: orchestrationNodeStatusSchema,
  totalNodes: z.number().int().nonnegative(),
  completedNodes: z.number().int().nonnegative(),
  blockedNodes: z.number().int().nonnegative(),
  failedNodes: z.number().int().nonnegative(),
  activeNodeIds: z.array(z.string().trim().min(1)).default([]),
  latestEventType: z.string().trim().min(1).optional(),
  snapshotPath: z.string().trim().min(1).optional(),
  updatedAt: z.string().trim().min(1)
});
export type OrchestrationSessionStatus = z.infer<typeof orchestrationSessionStatusSchema>;

export const sessionSnapshotSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  session: resumableSessionRecordSchema,
  nodes: z.array(taskGraphNodeRecordSchema).default([]),
  subtasks: z.array(subtaskRecordSchema).default([]),
  latestEventIndex: z.number().int().nonnegative(),
  verification: verificationOutcomeRecordSchema.optional(),
  activeNodeIds: z.array(z.string().trim().min(1)).default([]),
  completedNodeIds: z.array(z.string().trim().min(1)).default([]),
  blockedNodeIds: z.array(z.string().trim().min(1)).default([]),
  failedNodeIds: z.array(z.string().trim().min(1)).default([]),
  updatedAt: z.string().trim().min(1)
});
export type SessionSnapshotRecord = z.infer<typeof sessionSnapshotSchema>;

export const benchmarkResultRecordSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  benchmarkId: z.string().trim().min(1),
  scenarioId: z.string().trim().min(1),
  suite: z.string().trim().min(1),
  repo: z.string().trim().min(1),
  branch: z.string().trim().min(1),
  commit: z.string().trim().min(1),
  status: benchmarkStatusSchema.default('passed'),
  metrics: z.unknown().default({}),
  artifacts: z.array(executionArtifactReferenceSchema).default([]),
  startedAt: z.string().trim().min(1),
  finishedAt: z.string().trim().min(1),
  expectedSummary: z.string().trim().min(1),
  observedSummary: z.string().trim().min(1),
  timestamp: z.string().trim().min(1)
});
export type BenchmarkResultRecord = z.infer<typeof benchmarkResultRecordSchema>;

export const runtimePreDispatchInputSchema = z.object({
  route: z.string().trim().min(1),
  request: executionRequestEnvelopeSchema
});
export type RuntimePreDispatchInput = z.infer<typeof runtimePreDispatchInputSchema>;

const allowDecisionSchema = z.object({
  outcome: z.literal('allow'),
  approvalStatus: approvalStatusSchema.default('not_required'),
  reason: z.string().trim().min(1).optional(),
  evidence: z.array(executionEvidenceRecordSchema).default([])
});

const approvalRequiredDecisionSchema = z.object({
  outcome: z.literal('approval_required'),
  approvalStatus: z.literal('pending').default('pending'),
  code: z.string().trim().min(1),
  message: z.string().trim().min(1),
  evidence: z.array(executionEvidenceRecordSchema).default([])
});

const blockedDecisionSchema = z.object({
  outcome: z.literal('blocked'),
  approvalStatus: z.literal('blocked_by_policy').default('blocked_by_policy'),
  code: z.string().trim().min(1),
  message: z.string().trim().min(1),
  evidence: z.array(executionEvidenceRecordSchema).default([])
});

export const runtimePreDispatchDecisionSchema = z.discriminatedUnion('outcome', [
  allowDecisionSchema,
  approvalRequiredDecisionSchema,
  blockedDecisionSchema
]);
export type RuntimePreDispatchDecision = z.infer<typeof runtimePreDispatchDecisionSchema>;

export type RuntimePreDispatchHook = (
  input: RuntimePreDispatchInput
) => RuntimePreDispatchDecision;

export function createSessionEventRecord(input: {
  sessionId: string;
  eventIndex: number;
  eventType: string;
  payload?: unknown;
}): SessionEventRecord {
  return sessionEventRecordSchema.parse({
    schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
    sessionId: input.sessionId,
    eventIndex: input.eventIndex,
    eventType: input.eventType,
    payload: input.payload ?? {}
  });
}

export function createExecutionRequestEnvelope(input: {
  operation: string;
  payload: unknown;
  subSphereId?: string;
  traceId?: string;
  isolation?: ExecutionIsolationLevel;
  networkPolicy?: ExecutionNetworkPolicy;
  filesystemPolicy?: ExecutionFilesystemPolicy;
  approvalRequirement?: ApprovalRequirement;
}): ExecutionRequestEnvelope {
  return executionRequestEnvelopeSchema.parse({
    schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
    operation: input.operation,
    traceId: input.traceId,
    subSphereId: input.subSphereId,
    payload: input.payload ?? {},
    isolation: input.isolation ?? 'in_process',
    networkPolicy: input.networkPolicy ?? 'inherit',
    filesystemPolicy: input.filesystemPolicy ?? 'inherit',
    approvalRequirement: input.approvalRequirement ?? 'none'
  });
}

export function createExecutionResultEnvelope(input: {
  status?: ExecutionStatus;
  approvalStatus?: ApprovalStatus;
  actualIsolation?: ExecutionIsolationLevel;
  networkPolicy?: ExecutionNetworkPolicy;
  filesystemPolicy?: ExecutionFilesystemPolicy;
  degraded?: boolean;
  degradationReason?: string;
  output?: unknown;
  errorCode?: string;
  errorMessage?: string;
  verification?: VerificationOutcomeRecord;
  evidence?: ExecutionEvidenceRecord[];
}): ExecutionResultEnvelope {
  return executionResultEnvelopeSchema.parse({
    schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
    status: input.status ?? 'success',
    approvalStatus: input.approvalStatus ?? 'not_required',
    actualIsolation: input.actualIsolation,
    networkPolicy: input.networkPolicy ?? 'inherit',
    filesystemPolicy: input.filesystemPolicy ?? 'inherit',
    degraded: input.degraded ?? false,
    degradationReason: input.degradationReason,
    output: input.output,
    errorCode: input.errorCode,
    errorMessage: input.errorMessage,
    verification: input.verification,
    evidence: input.evidence ?? []
  });
}

export function createRuntimeQueryTrace(input: {
  subSphereId: string;
  query: string;
  providerId: string;
  outputText?: string;
  traceId?: string;
  status?: ExecutionStatus;
  approvalStatus?: ApprovalStatus;
  actualIsolation?: ExecutionIsolationLevel;
  networkPolicy?: ExecutionNetworkPolicy;
  filesystemPolicy?: ExecutionFilesystemPolicy;
  degraded?: boolean;
  degradationReason?: string;
  errorCode?: string;
  errorMessage?: string;
  evidence?: ExecutionEvidenceRecord[];
}): ExecutionTraceEnvelope {
  return executionTraceEnvelopeSchema.parse({
    request: createExecutionRequestEnvelope({
      operation: 'runtime.sub_sphere_query',
      subSphereId: input.subSphereId,
      traceId: input.traceId,
      payload: {
        query: input.query,
        providerId: input.providerId
      },
      isolation: input.actualIsolation ?? 'in_process',
      networkPolicy: input.networkPolicy ?? 'inherit',
      filesystemPolicy: input.filesystemPolicy ?? 'inherit'
    }),
    result: createExecutionResultEnvelope({
      status: input.status ?? 'success',
      approvalStatus: input.approvalStatus ?? 'not_required',
      actualIsolation: input.actualIsolation,
      networkPolicy: input.networkPolicy,
      filesystemPolicy: input.filesystemPolicy,
      degraded: input.degraded,
      degradationReason: input.degradationReason,
      output:
        input.outputText === undefined
          ? undefined
          : {
              subSphereId: input.subSphereId,
              providerId: input.providerId,
              outputText: input.outputText
            },
      errorCode: input.errorCode,
      errorMessage: input.errorMessage,
      evidence: input.evidence ?? []
    })
  });
}

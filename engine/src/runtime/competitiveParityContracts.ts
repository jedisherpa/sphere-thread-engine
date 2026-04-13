import { z } from 'zod';

export const COMPETITIVE_PARITY_SCHEMA_VERSION = 'competitive-parity-foundations.v1' as const;

export const executionIsolationSchema = z.enum([
  'in_process',
  'sandbox_preferred',
  'sandbox_required'
]);
export type ExecutionIsolationLevel = z.infer<typeof executionIsolationSchema>;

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

export const executionRequestEnvelopeSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  operation: z.string().trim().min(1),
  traceId: z.string().trim().min(1).optional(),
  subSphereId: z.string().trim().min(1).optional(),
  payload: z.unknown().default({}),
  isolation: executionIsolationSchema.default('in_process'),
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
  artifacts: z.array(executionArtifactReferenceSchema).default([])
});
export type ExecutionEvidenceRecord = z.infer<typeof executionEvidenceRecordSchema>;

export const verificationOutcomeRecordSchema = z.object({
  status: verificationStatusSchema.default('not_run'),
  verifier: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  details: z.unknown().default({})
});
export type VerificationOutcomeRecord = z.infer<typeof verificationOutcomeRecordSchema>;

export const executionResultEnvelopeSchema = z.object({
  schemaVersion: z.literal(COMPETITIVE_PARITY_SCHEMA_VERSION),
  status: executionStatusSchema.default('success'),
  approvalStatus: approvalStatusSchema.default('not_required'),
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

export function createExecutionRequestEnvelope(input: {
  operation: string;
  payload: unknown;
  subSphereId?: string;
  traceId?: string;
  isolation?: ExecutionIsolationLevel;
  approvalRequirement?: ApprovalRequirement;
}): ExecutionRequestEnvelope {
  return executionRequestEnvelopeSchema.parse({
    schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
    operation: input.operation,
    traceId: input.traceId,
    subSphereId: input.subSphereId,
    payload: input.payload ?? {},
    isolation: input.isolation ?? 'in_process',
    approvalRequirement: input.approvalRequirement ?? 'none'
  });
}

export function createExecutionResultEnvelope(input: {
  status?: ExecutionStatus;
  approvalStatus?: ApprovalStatus;
  output?: unknown;
  errorCode?: string;
  errorMessage?: string;
  evidence?: ExecutionEvidenceRecord[];
}): ExecutionResultEnvelope {
  return executionResultEnvelopeSchema.parse({
    schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
    status: input.status ?? 'success',
    approvalStatus: input.approvalStatus ?? 'not_required',
    output: input.output,
    errorCode: input.errorCode,
    errorMessage: input.errorMessage,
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
      }
    }),
    result: createExecutionResultEnvelope({
      status: input.status ?? 'success',
      approvalStatus: input.approvalStatus ?? 'not_required',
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

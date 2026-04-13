import {
  type ExecutionEvidenceRecord,
  type ExecutionResultEnvelope
} from './competitiveParityContracts.js';

export type AggregationInput = {
  nodeIds: string[];
  results: Map<string, ExecutionResultEnvelope>;
};

export type AggregationOutput = {
  summary: string;
  evidence: ExecutionEvidenceRecord[];
};

export function aggregateNodeResults(input: AggregationInput): AggregationOutput {
  const summaries = input.nodeIds.flatMap((nodeId) => {
    const result = input.results.get(nodeId);
    if (!result) {
      return [];
    }
    if (result.output && typeof result.output === 'object' && result.output !== null) {
      const maybeSummary = (result.output as Record<string, unknown>).summary;
      if (typeof maybeSummary === 'string' && maybeSummary.trim().length > 0) {
        return [maybeSummary.trim()];
      }
    }
    return result.errorMessage ? [result.errorMessage] : [];
  });

  const summary =
    summaries.length > 0
      ? summaries.join('\n')
      : 'No child node outputs were available for aggregation.';

  return {
    summary,
    evidence: [
      {
        evidenceId: 'aggregate-summary',
        kind: 'aggregate',
        summary: 'Aggregated completed child node outputs.',
        details: {
          nodeCount: input.nodeIds.length,
          includedSummaries: summaries.length
        },
        artifacts: []
      }
    ]
  };
}

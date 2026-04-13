import {
  type VerificationOutcomeRecord
} from './competitiveParityContracts.js';

export function runVerification(input: {
  aggregatedSummary: string;
  expectedNodeCount: number;
  completedNodeCount: number;
}): VerificationOutcomeRecord {
  const passed =
    input.aggregatedSummary.trim().length > 0 &&
    input.completedNodeCount >= input.expectedNodeCount;

  return {
    status: passed ? 'passed' : 'failed',
    verifier: 'stage4.rule_based',
    summary: passed
      ? 'Aggregate summary satisfied the expected node-completion rule.'
      : 'Aggregate summary was incomplete or some expected nodes did not complete.',
    details: {
      expectedNodeCount: input.expectedNodeCount,
      completedNodeCount: input.completedNodeCount
    }
  };
}

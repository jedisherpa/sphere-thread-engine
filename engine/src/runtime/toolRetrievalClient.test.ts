import { describe, expect, it } from 'vitest';
import { ToolRetrievalClient } from './toolRetrievalClient.js';

describe('toolRetrievalClient', () => {
  it('parses a valid retrieval response', async () => {
    const client = new ToolRetrievalClient(async () => ({
      query: 'plan runtime work',
      threshold: 0.2,
      candidates: [
        {
          toolId: 'file_search',
          displayName: 'File Search',
          sourceKind: 'local_tool',
          score: 0.9,
          reasoning: 'matched retrieval terms',
          freshnessSensitive: false,
          sources: []
        }
      ]
    }));

    const plan = await client.retrieve({ query: 'plan runtime work' });
    expect(plan?.candidates).toHaveLength(1);
    expect(plan?.candidates[0]?.toolId).toBe('file_search');
  });

  it('degrades to null on invalid response when failClosed is disabled', async () => {
    const client = new ToolRetrievalClient(async () => ({ bad: true }));
    await expect(client.retrieve({ query: 'invalid' })).resolves.toBeNull();
  });
});

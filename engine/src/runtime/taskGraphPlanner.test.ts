import { describe, expect, it } from 'vitest';
import { createPlanningTaskGraph } from './taskGraphPlanner.js';

describe('taskGraphPlanner', () => {
  it('creates a bounded planning graph with a parallel branch', () => {
    const graph = createPlanningTaskGraph({
      objective: 'Ship parity stage four',
      constraints: ['preserve compatibility']
    });

    expect(graph.nodes).toHaveLength(4);
    expect(graph.rootNodeId).toBe('verify-plan');
    const skillNodes = graph.nodes.filter((node) => node.kind === 'skill');
    expect(skillNodes).toHaveLength(2);
    expect(skillNodes.every((node) => node.dependsOn.length === 0)).toBe(true);
  });
});

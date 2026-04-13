import { describe, expect, it } from 'vitest';
import { createExecutionSubstrate } from './executionSubstrate.js';

describe('executionSubstrate', () => {
  it('runs in-process execution directly', async () => {
    const substrate = createExecutionSubstrate();
    const result = await substrate.execute({
      command: process.execPath,
      args: ['-e', 'process.stdout.write("ok")'],
      cwd: process.cwd(),
      isolation: 'in_process',
      networkPolicy: 'inherit',
      filesystemPolicy: 'inherit'
    });
    expect(result.mode).toBe('in_process');
    expect(result.stdout).toBe('ok');
    expect(result.degraded).toBe(false);
  });

  it('degrades sandbox_preferred when Stage 1 sandbox capabilities are unavailable', async () => {
    const substrate = createExecutionSubstrate();
    const result = await substrate.execute({
      command: process.execPath,
      args: ['-e', 'process.stdout.write("fallback")'],
      cwd: process.cwd(),
      isolation: 'sandbox_preferred',
      networkPolicy: 'disabled',
      filesystemPolicy: 'readonly',
      allowlistedRoots: [process.cwd()]
    });
    expect(result.mode).toBe('in_process');
    expect(result.grantedIsolation).toBe('in_process');
    expect(result.degraded).toBe(true);
    expect(result.degradationReason).toContain('cannot guarantee');
  });

  it('fails closed for sandbox_required when sandbox capabilities are unavailable', async () => {
    const substrate = createExecutionSubstrate();
    await expect(
      substrate.execute({
        command: process.execPath,
        args: ['-e', 'process.stdout.write("blocked")'],
        cwd: process.cwd(),
        isolation: 'sandbox_required',
        networkPolicy: 'disabled',
        filesystemPolicy: 'readonly',
        allowlistedRoots: [process.cwd()]
      })
    ).rejects.toMatchObject({
      code: 'SANDBOX_REQUIRED_UNAVAILABLE'
    });
  });
});

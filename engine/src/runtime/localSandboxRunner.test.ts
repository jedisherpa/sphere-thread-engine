import { describe, expect, it } from 'vitest';
import { createLocalSandboxRunner } from './localSandboxRunner.js';

describe('localSandboxRunner', () => {
  it('rejects cwd outside allowlisted roots', async () => {
    const runner = createLocalSandboxRunner();
    const result = await runner.execute({
      command: process.execPath,
      args: ['-e', 'process.stdout.write("ok")'],
      cwd: process.cwd(),
      isolation: 'sandbox_preferred',
      networkPolicy: 'inherit',
      filesystemPolicy: 'inherit',
      allowlistedRoots: ['/tmp/not-this-root']
    });
    expect(result.supported).toBe(false);
    if (!result.supported) {
      expect(result.reason).toContain('allowlisted roots');
    }
  });

  it('reports unsupported when disabled network is requested', async () => {
    const runner = createLocalSandboxRunner();
    const result = await runner.execute({
      command: process.execPath,
      args: ['-e', 'process.stdout.write("ok")'],
      cwd: process.cwd(),
      isolation: 'sandbox_preferred',
      networkPolicy: 'disabled',
      filesystemPolicy: 'inherit',
      allowlistedRoots: [process.cwd()]
    });
    expect(result.supported).toBe(false);
  });
});

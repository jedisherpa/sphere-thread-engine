import { spawn } from 'node:child_process';
import {
  type ExecutionFilesystemPolicy,
  type ExecutionIsolationLevel,
  type ExecutionNetworkPolicy
} from './competitiveParityContracts.js';
import {
  createLocalSandboxRunner,
  type LocalSandboxRunner
} from './localSandboxRunner.js';

export type ExecutionSubstrateMode = 'in_process' | 'sandbox_local';

export type ExecutionSubstrateRequest = {
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
  isolation: ExecutionIsolationLevel;
  networkPolicy: ExecutionNetworkPolicy;
  filesystemPolicy: ExecutionFilesystemPolicy;
  timeoutMs?: number;
  allowlistedRoots?: string[];
};

export type ExecutionSubstrateResult = {
  mode: ExecutionSubstrateMode;
  grantedIsolation: ExecutionIsolationLevel;
  networkPolicy: ExecutionNetworkPolicy;
  filesystemPolicy: ExecutionFilesystemPolicy;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
  degraded: boolean;
  degradationReason?: string;
};

export class ExecutionSubstratePolicyError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ExecutionSubstratePolicyError';
    this.code = code;
  }
}

export type ExecutionSubstrate = {
  execute(request: ExecutionSubstrateRequest): Promise<ExecutionSubstrateResult>;
};

type CreateExecutionSubstrateOptions = {
  localSandboxRunner?: LocalSandboxRunner;
};

function buildFilteredEnv(inputEnv: Record<string, string> | undefined): Record<string, string> {
  const passthroughKeys = ['PATH', 'HOME', 'TMPDIR', 'TMP', 'TEMP', 'SystemRoot', 'ComSpec'];
  const base = Object.create(null) as Record<string, string>;
  for (const key of passthroughKeys) {
    const value = process.env[key];
    if (value) {
      base[key] = value;
    }
  }
  for (const [key, value] of Object.entries(inputEnv ?? {})) {
    if (key.trim()) {
      base[key] = value;
    }
  }
  return base;
}

async function runInProcess(request: ExecutionSubstrateRequest): Promise<ExecutionSubstrateResult> {
  const startedAt = Date.now();
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];

  return new Promise<ExecutionSubstrateResult>((resolve, reject) => {
    const child = spawn(request.command, request.args, {
      cwd: request.cwd,
      env: buildFilteredEnv(request.env),
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let settled = false;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    const finalize = (callback: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      if (timeoutHandle) {
        clearTimeout(timeoutHandle);
      }
      callback();
    };

    child.stdout?.on('data', (chunk) => {
      stdoutChunks.push(String(chunk));
    });
    child.stderr?.on('data', (chunk) => {
      stderrChunks.push(String(chunk));
    });
    child.on('error', (error) => finalize(() => reject(error)));
    child.on('close', (code) =>
      finalize(() =>
        resolve({
          mode: 'in_process',
          grantedIsolation: 'in_process',
          networkPolicy: request.networkPolicy,
          filesystemPolicy: request.filesystemPolicy,
          stdout: stdoutChunks.join(''),
          stderr: stderrChunks.join(''),
          exitCode: code,
          durationMs: Math.max(0, Date.now() - startedAt),
          degraded: false
        })
      )
    );

    if (request.timeoutMs && Number.isFinite(request.timeoutMs) && request.timeoutMs > 0) {
      timeoutHandle = setTimeout(() => {
        child.kill('SIGTERM');
        finalize(() => reject(new Error(`execution timed out after ${request.timeoutMs}ms`)));
      }, request.timeoutMs);
    }
  });
}

export function createExecutionSubstrate(
  options: CreateExecutionSubstrateOptions = {}
): ExecutionSubstrate {
  const localSandboxRunner = options.localSandboxRunner ?? createLocalSandboxRunner();

  return {
    async execute(request: ExecutionSubstrateRequest): Promise<ExecutionSubstrateResult> {
      if (request.isolation === 'in_process') {
        return runInProcess(request);
      }

      const sandboxResult = await localSandboxRunner.execute({
        ...request
      });

      if (sandboxResult.supported) {
        return {
          ...sandboxResult.result,
          degraded: false
        };
      }

      if (request.isolation === 'sandbox_required') {
        throw new ExecutionSubstratePolicyError(
          'SANDBOX_REQUIRED_UNAVAILABLE',
          sandboxResult.reason
        );
      }

      const downgraded = await runInProcess(request);
      return {
        ...downgraded,
        degraded: true,
        degradationReason: sandboxResult.reason
      };
    }
  };
}

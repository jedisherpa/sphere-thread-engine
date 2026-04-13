import { spawn } from 'node:child_process';
import path from 'node:path';
import {
  type ExecutionFilesystemPolicy,
  type ExecutionIsolationLevel,
  type ExecutionNetworkPolicy
} from './competitiveParityContracts.js';

export type LocalSandboxRequest = {
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
  timeoutMs?: number;
  isolation: ExecutionIsolationLevel;
  networkPolicy: ExecutionNetworkPolicy;
  filesystemPolicy: ExecutionFilesystemPolicy;
  allowlistedRoots?: string[];
};

export type LocalSandboxResult = {
  mode: 'sandbox_local';
  grantedIsolation: ExecutionIsolationLevel;
  networkPolicy: ExecutionNetworkPolicy;
  filesystemPolicy: ExecutionFilesystemPolicy;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
};

export type UnsupportedSandboxResult = {
  supported: false;
  reason: string;
};

export type SupportedSandboxResult = {
  supported: true;
  result: LocalSandboxResult;
};

export type LocalSandboxRunnerResult = UnsupportedSandboxResult | SupportedSandboxResult;

export type LocalSandboxRunner = {
  execute(request: LocalSandboxRequest): Promise<LocalSandboxRunnerResult>;
};

function isInsideAllowlistedRoot(candidate: string, allowlistedRoots: string[]): boolean {
  if (allowlistedRoots.length === 0) {
    return true;
  }
  return allowlistedRoots.some((root) => {
    const normalizedRoot = path.resolve(root);
    const normalizedCandidate = path.resolve(candidate);
    return (
      normalizedCandidate === normalizedRoot ||
      normalizedCandidate.startsWith(`${normalizedRoot}${path.sep}`)
    );
  });
}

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

async function spawnCommand(
  request: LocalSandboxRequest
): Promise<LocalSandboxResult> {
  const startedAt = Date.now();
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];

  return new Promise<LocalSandboxResult>((resolve, reject) => {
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
          mode: 'sandbox_local',
          grantedIsolation: request.isolation,
          networkPolicy: request.networkPolicy,
          filesystemPolicy: request.filesystemPolicy,
          stdout: stdoutChunks.join(''),
          stderr: stderrChunks.join(''),
          exitCode: code,
          durationMs: Math.max(0, Date.now() - startedAt)
        })
      )
    );

    if (request.timeoutMs && Number.isFinite(request.timeoutMs) && request.timeoutMs > 0) {
      timeoutHandle = setTimeout(() => {
        child.kill('SIGTERM');
        finalize(() => reject(new Error(`sandbox execution timed out after ${request.timeoutMs}ms`)));
      }, request.timeoutMs);
    }
  });
}

export function createLocalSandboxRunner(): LocalSandboxRunner {
  return {
    async execute(request: LocalSandboxRequest): Promise<LocalSandboxRunnerResult> {
      const allowlistedRoots = (request.allowlistedRoots ?? []).map((entry) => path.resolve(entry));
      const requestedCwd = path.resolve(request.cwd ?? process.cwd());

      if (!isInsideAllowlistedRoot(requestedCwd, allowlistedRoots)) {
        return {
          supported: false,
          reason: `cwd is outside allowlisted roots: ${requestedCwd}`
        };
      }

      if (request.networkPolicy === 'disabled') {
        return {
          supported: false,
          reason: 'sandbox_local cannot guarantee network disablement in Stage 1'
        };
      }

      if (request.filesystemPolicy === 'readonly') {
        return {
          supported: false,
          reason: 'sandbox_local cannot guarantee readonly filesystem mode in Stage 1'
        };
      }

      const result = await spawnCommand(request);
      return {
        supported: true,
        result
      };
    }
  };
}

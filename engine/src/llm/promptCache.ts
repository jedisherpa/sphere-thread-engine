import fs from 'node:fs';
import path from 'node:path';
import type { ChatParams, ChatResponse, PromptCacheMetadata } from './types.js';

export type PromptCacheKey = {
  digest: string;
  providerName: string;
};

export type PromptCacheEntry = {
  keyDigest: string;
  providerName: string;
  createdAt: string;
  fingerprint: string;
  response: ChatResponse;
};

export type PromptCacheDecision = {
  status: 'hit' | 'miss' | 'bypassed';
  reason: string;
  key?: PromptCacheKey;
};

export class FilePromptCacheStore {
  constructor(readonly rootDir: string) {
    fs.mkdirSync(rootDir, { recursive: true });
  }

  lookup(key: PromptCacheKey): PromptCacheEntry | undefined {
    const file = this.filePath(key.digest);
    if (!fs.existsSync(file)) {
      return undefined;
    }
    return JSON.parse(fs.readFileSync(file, 'utf8')) as PromptCacheEntry;
  }

  put(entry: PromptCacheEntry) {
    fs.writeFileSync(this.filePath(entry.keyDigest), JSON.stringify(entry, null, 2));
  }

  clear() {
    if (!fs.existsSync(this.rootDir)) {
      return;
    }
    for (const entry of fs.readdirSync(this.rootDir)) {
      fs.rmSync(path.join(this.rootDir, entry), { force: true });
    }
  }

  entryCount() {
    if (!fs.existsSync(this.rootDir)) {
      return 0;
    }
    return fs
      .readdirSync(this.rootDir, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .length;
  }

  status() {
    return {
      enabled: true,
      writable: true,
      rootDir: this.rootDir,
      entryCount: this.entryCount()
    };
  }

  private filePath(digest: string) {
    return path.join(this.rootDir, `${digest}.json`);
  }
}

let defaultStore: FilePromptCacheStore | null = null;

export function getDefaultPromptCacheStore() {
  if (defaultStore) {
    return defaultStore;
  }
  defaultStore = new FilePromptCacheStore(
    process.env.SPHERE_PROMPT_CACHE_DIR ?? '.sphere-thread-engine/prompt-cache'
  );
  return defaultStore;
}

export function buildPromptCacheDecision(
  providerName: string,
  params: ChatParams
): PromptCacheDecision {
  if (params.stream) {
    return { status: 'bypassed', reason: 'streaming responses are not cached' };
  }
  if (params.cache?.enabled === false) {
    return { status: 'bypassed', reason: 'cache explicitly disabled' };
  }
  if (params.cache?.privacy === 'private') {
    return { status: 'bypassed', reason: 'request marked private' };
  }
  if (params.cache?.freshness === 'live') {
    return { status: 'bypassed', reason: 'request requires live freshness' };
  }
  if ((params.temperature ?? 0) > 0.3) {
    return { status: 'bypassed', reason: 'temperature exceeds cache policy threshold' };
  }

  const fingerprint = promptFingerprint(params);
  if (looksSecretLike(fingerprint)) {
    return { status: 'bypassed', reason: 'prompt appears to contain secrets' };
  }

  return {
    status: 'miss',
    reason: 'request eligible for prompt cache',
    key: {
      digest: stableDigest(`${providerName}\n${fingerprint}`),
      providerName
    }
  };
}

export function promptFingerprint(params: ChatParams) {
  return [
    `model:${params.model}`,
    `temperature:${params.temperature ?? 'none'}`,
    `max_tokens:${params.max_tokens ?? 'none'}`,
    ...params.messages.map((message) => `${message.role}:${normalize(message.content)}`)
  ].join('\n');
}

export function toCacheMetadata(
  decision: PromptCacheDecision,
  createdAt?: string
): PromptCacheMetadata {
  return {
    status: decision.status,
    keyDigest: decision.key?.digest,
    reason: decision.reason,
    createdAt
  };
}

export function createCacheEntry(
  decision: PromptCacheDecision,
  params: ChatParams,
  response: ChatResponse
): PromptCacheEntry | null {
  if (!decision.key || decision.status !== 'miss') {
    return null;
  }
  return {
    keyDigest: decision.key.digest,
    providerName: decision.key.providerName,
    createdAt: new Date().toISOString(),
    fingerprint: promptFingerprint(params),
    response
  };
}

function normalize(input: string) {
  return input.trim().replace(/\s+/g, ' ');
}

function looksSecretLike(input: string) {
  const lower = input.toLowerCase();
  return (
    lower.includes('api_key') ||
    lower.includes('bearer ') ||
    lower.includes('authorization:') ||
    lower.includes('private_key') ||
    lower.includes('secret=')
  );
}

function stableDigest(input: string) {
  let hash = BigInt('0xcbf29ce484222325');
  const prime = BigInt('0x100000001b3');
  for (const byte of Buffer.from(input)) {
    hash ^= BigInt(byte);
    hash = BigInt.asUintN(64, hash * prime);
  }
  return hash.toString(16).padStart(16, '0');
}

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildPromptCacheDecision,
  createCacheEntry,
  FilePromptCacheStore,
  promptFingerprint
} from './promptCache.js';

function tempDir() {
  return path.join(process.cwd(), `.tmp-prompt-cache-${Date.now()}-${Math.random()}`);
}

describe('promptCache', () => {
  it('produces a stable fingerprint for equivalent prompts', () => {
    const a = promptFingerprint({
      model: 'm1',
      messages: [{ role: 'user', content: 'hello   world' }]
    });
    const b = promptFingerprint({
      model: 'm1',
      messages: [{ role: 'user', content: 'hello world' }]
    });
    expect(a).toBe(b);
  });

  it('round-trips entries through the file store', () => {
    const rootDir = tempDir();
    const store = new FilePromptCacheStore(rootDir);
    const decision = buildPromptCacheDecision('kimi', {
      model: 'm1',
      messages: [{ role: 'user', content: 'cache this prompt' }],
      temperature: 0
    });
    const entry = createCacheEntry(decision, {
      model: 'm1',
      messages: [{ role: 'user', content: 'cache this prompt' }],
      temperature: 0
    }, {
      choices: [{ message: { content: 'cached response' } }]
    });

    expect(entry).not.toBeNull();
    store.put(entry!);
    expect(store.lookup(decision.key!)).toMatchObject({
      response: { choices: [{ message: { content: 'cached response' } }] }
    });
    store.clear();
    fs.rmSync(rootDir, { recursive: true, force: true });
  });
});

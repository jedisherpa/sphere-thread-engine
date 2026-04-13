import { env } from '../config/env.js';
import { createOpenAIClient } from './openaiClient.js';
import type { ChatParams, ChatResponse, ChatChunk } from './types.js';
import {
  buildPromptCacheDecision,
  createCacheEntry,
  getDefaultPromptCacheStore,
  toCacheMetadata
} from './promptCache.js';
import type { ProviderSpec } from './providers.js';

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tryChat(
  spec: ProviderSpec,
  params: ChatParams
): Promise<ChatResponse | AsyncIterable<ChatChunk>> {
  const client = createOpenAIClient({
    name: spec.name,
    baseUrl: spec.baseUrl,
    apiKey: spec.apiKey,
    timeoutMs: env.LLM_HEALTH_CHECK_DELAY_MS
  });
  return client.chat(params);
}

function pickError(err: unknown): unknown {
  if (err && typeof err === 'object' && 'errors' in err && Array.isArray((err as any).errors)) {
    return (err as any).errors[0] ?? err;
  }
  return err;
}

export async function callWithRetry(
  spec: ProviderSpec,
  params: ChatParams
): Promise<ChatResponse | AsyncIterable<ChatChunk>> {
  const promptCacheStore = getDefaultPromptCacheStore();
  const primaryDecision = buildPromptCacheDecision(spec.name, params);
  if (primaryDecision.key) {
    const hit = promptCacheStore.lookup(primaryDecision.key);
    if (hit) {
      return {
        ...hit.response,
        cache: toCacheMetadata({ ...primaryDecision, status: 'hit' }, hit.createdAt)
      };
    }
  }

  const primaryPromise = tryChat(spec, params);

  if (!spec.fallbackApiKey) {
    const response = await primaryPromise;
    if (!isAsyncIterable(response)) {
      const entry = createCacheEntry(primaryDecision, params, response);
      if (entry) {
        promptCacheStore.put(entry);
      }
      return { ...response, cache: toCacheMetadata(primaryDecision, entry?.createdAt) };
    }
    return response;
  }

  const fallbackKeySpec: ProviderSpec = {
    ...spec,
    apiKey: spec.fallbackApiKey
  };

  const fallbackKeyPromise = delay(env.LLM_RETRY_DELAY_MS).then(() =>
    tryChat(fallbackKeySpec, params)
  );

  try {
    const response = await Promise.any([primaryPromise, fallbackKeyPromise]);
    if (!isAsyncIterable(response)) {
      const entry = createCacheEntry(primaryDecision, params, response);
      if (entry) {
        promptCacheStore.put(entry);
      }
      return { ...response, cache: toCacheMetadata(primaryDecision, entry?.createdAt) };
    }
    return response;
  } catch (err) {
    if (!spec.fallbackModel) {
      throw pickError(err);
    }
  }

  const fallbackModelSpec: ProviderSpec = {
    ...fallbackKeySpec,
    model: spec.fallbackModel
  };

  try {
    const fallbackParams = { ...params, model: spec.fallbackModel };
    const fallbackDecision = buildPromptCacheDecision(fallbackModelSpec.name, fallbackParams);
    const response = await tryChat(fallbackModelSpec, fallbackParams);
    if (!isAsyncIterable(response)) {
      const entry = createCacheEntry(fallbackDecision, fallbackParams, response);
      if (entry) {
        promptCacheStore.put(entry);
      }
      return { ...response, cache: toCacheMetadata(fallbackDecision, entry?.createdAt) };
    }
    return response;
  } catch (err) {
    throw pickError(err);
  }
}

function isAsyncIterable<T>(value: unknown): value is AsyncIterable<T> {
  return value != null && typeof (value as AsyncIterable<T>)[Symbol.asyncIterator] === 'function';
}

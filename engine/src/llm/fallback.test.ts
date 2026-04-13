import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const chatMock = vi.fn();

vi.mock('./openaiClient.js', () => ({
  createOpenAIClient: vi.fn(() => ({
    chat: chatMock
  }))
}));

describe('callWithRetry prompt cache', () => {
  beforeEach(() => {
    chatMock.mockReset();
    vi.resetModules();
    const rootDir = path.join(process.cwd(), '.sphere-thread-engine/prompt-cache');
    fs.rmSync(rootDir, { recursive: true, force: true });
    process.env.DATABASE_URL = 'postgres://local/test';
    process.env.KIMI_API_KEY = 'test-key';
    process.env.CORS_ORIGINS = 'http://localhost:3000';
    process.env.LENS_PACK = 'default';
    process.env.ADMIN_PANEL_PASSWORD = 'test-password';
    process.env.TELEGRAM_BOT_TOKEN = 'telegram-token';
    process.env.WS_TOKEN_SECRET = '12345678901234567890123456789012';
  });

  it('reuses cached non-stream responses on repeated calls', async () => {
    chatMock.mockResolvedValue({
      choices: [{ message: { content: 'cached reply' } }],
      usage: { prompt_tokens: 1, completion_tokens: 1 }
    });

    const { callWithRetry } = await import('./fallback.js');
    const spec = {
      name: 'kimi',
      baseUrl: 'https://example.com',
      apiKey: 'key',
      model: 'm1'
    };
    const params = {
      model: 'm1',
      messages: [{ role: 'user' as const, content: 'repeatable prompt' }],
      temperature: 0
    };

    const first = await callWithRetry(spec, params);
    const second = await callWithRetry(spec, params);

    expect(chatMock).toHaveBeenCalledTimes(1);
    expect(first).not.toBeNull();
    expect(second).toMatchObject({
      cache: {
        status: 'hit'
      }
    });
  });
});

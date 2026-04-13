export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type PromptCacheRequest = {
  enabled?: boolean;
  privacy?: 'default' | 'private';
  freshness?: 'stable' | 'live';
};

export type PromptCacheMetadata = {
  status: 'hit' | 'miss' | 'bypassed';
  keyDigest?: string;
  reason?: string;
  createdAt?: string;
};

export type ChatParams = {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
  cache?: PromptCacheRequest;
};

export type ChatChoice = {
  message?: { content: string };
  delta?: { content?: string };
};

export type ChatResponse = {
  choices: ChatChoice[];
  usage?: { prompt_tokens: number; completion_tokens: number };
  cache?: PromptCacheMetadata;
};

export type ChatChunk = {
  choices: ChatChoice[];
};

export interface LLMProvider {
  name: string;
  chat(params: ChatParams): Promise<ChatResponse | AsyncIterable<ChatChunk>>;
}

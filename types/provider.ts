export type ProviderType = 'gemini' | 'deepseek' | 'kimi' | 'siliconflow';

export interface ProviderConfig {
  provider: ProviderType;
  apiKey: string;
  displayName: string;
  baseUrl: string;
  models: string[];
  enabled: boolean;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: ProviderType;
  description?: string;
  maxTokens: number;
}

export interface StreamChunk {
  content: string;
  thinkingContent?: string;
  done: boolean;
  provider?: ProviderType;
  model?: string;
  usage?: TokenUsage;
  finishReason?: string;
  error?: StreamError;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface StreamError {
  code: string;
  message: string;
  retryable: boolean;
}

export interface ValidateKeyRequest {
  provider: ProviderType;
  apiKey: string;
}

export interface ValidateKeyResponse {
  valid: boolean;
  models: string[];
  error?: string;
}

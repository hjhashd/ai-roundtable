export type CustomProviderType = `custom_${string}`;

export interface ModelEntry {
  id: string;
  name: string;
  description?: string;
  maxTokens?: number;
  supported?: boolean;
}

export interface CustomProvider {
  id: CustomProviderType;
  name: string;
  displayName: string;
  baseUrl: string;
  apiKey: string;
  protocol: 'openai-compatible' | 'gemini';
  models: ModelEntry[];
  enabled: boolean;
  useProxy: boolean;
  proxyEnabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CreateProviderFormData {
  name: string;
  displayName: string;
  baseUrl: string;
  apiKey: string;
  protocol: 'openai-compatible' | 'gemini';
  modelIds: string[];
}

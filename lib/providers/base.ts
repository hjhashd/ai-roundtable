import { ProviderType, ProviderConfig } from '@/types/provider';
import { AIModel } from '@/types/chat';
import { SUPPORTED_MODELS } from '@/constants';

export interface ChatResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason?: string;
}

export function getProviderConfig(
  provider: ProviderType,
  apiKeys: Partial<Record<ProviderType, string>>
): ProviderConfig {
  const configs: Record<ProviderType, ProviderConfig> = {
    gemini: {
      provider: 'gemini',
      apiKey: apiKeys.gemini || '',
      displayName: 'Google Gemini',
      baseUrl: '',
      models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash'],
      enabled: !!apiKeys.gemini,
    },
    deepseek: {
      provider: 'deepseek',
      apiKey: apiKeys.deepseek || '',
      displayName: 'DeepSeek',
      baseUrl: 'https://api.deepseek.com/v1',
      models: ['deepseek-chat', 'deepseek-reasoner'],
      enabled: !!apiKeys.deepseek,
    },
    kimi: {
      provider: 'kimi',
      apiKey: apiKeys.kimi || '',
      displayName: 'Kimi (Moonshot)',
      baseUrl: 'https://api.moonshot.cn/v1',
      models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'],
      enabled: !!apiKeys.kimi,
    },
    siliconflow: {
      provider: 'siliconflow',
      apiKey: apiKeys.siliconflow || '',
      displayName: 'SiliconFlow',
      baseUrl: 'https://api.siliconflow.cn/v1',
      models: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct'],
      enabled: !!apiKeys.siliconflow,
    },
  };

  return configs[provider];
}

export function getModelsByProvider(provider: ProviderType): AIModel[] {
  return SUPPORTED_MODELS.filter(m => m.provider === provider);
}

export function getModelById(modelId: string): AIModel | undefined {
  return SUPPORTED_MODELS.find(m => m.id === modelId);
}

export function getModelByIdDynamic(
  modelId: string,
  customModels: AIModel[] = []
): AIModel | undefined {
  const model = SUPPORTED_MODELS.find(m => m.id === modelId);
  if (model) return model;
  return customModels.find(m => m.id === modelId);
}

export function mergeModelsWithCustom(
  customModels: AIModel[]
): AIModel[] {
  return [...SUPPORTED_MODELS, ...customModels];
}

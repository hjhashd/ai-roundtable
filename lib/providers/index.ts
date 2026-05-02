import { ProviderType, ProviderConfig } from '@/types/provider';
import { getProviderConfig } from './base';

export { getProviderConfig } from './base';

export function createProviderConfig(
  provider: ProviderType,
  apiKeys: Partial<Record<ProviderType, string>>
): ProviderConfig {
  return {
    ...getProviderConfig(provider, apiKeys),
    apiKey: apiKeys[provider] || '',
  };
}

const DEFAULT_MASK_CHAR = '*';
const DEFAULT_PREFIX_LENGTH = 3;
const DEFAULT_SUFFIX_LENGTH = 4;

export function maskApiKey(apiKey: string): string {
  if (!apiKey || apiKey.length <= 8) {
    return '***masked***';
  }

  const prefix = apiKey.slice(0, Math.min(DEFAULT_PREFIX_LENGTH, apiKey.length - DEFAULT_SUFFIX_LENGTH - 1));
  const suffix = apiKey.slice(-Math.min(DEFAULT_SUFFIX_LENGTH, apiKey.length - DEFAULT_PREFIX_LENGTH - 1));
  const maskLength = Math.max(4, apiKey.length - prefix.length - suffix.length);
  const mask = DEFAULT_MASK_CHAR.repeat(maskLength);

  let result = `${prefix}${mask}${suffix}`;
  if (result.length > 64) {
    result = `${apiKey.slice(0, 3)}${DEFAULT_MASK_CHAR.repeat(10)}${apiKey.slice(-4)}`;
  }
  return result;
}

export function maskApiKeyWithConfig(
  apiKey: string,
  options?: {
    prefixLength?: number;
    suffixLength?: number;
    maskChar?: string;
  }
): string {
  if (!apiKey) return '';

  const {
    prefixLength = DEFAULT_PREFIX_LENGTH,
    suffixLength = DEFAULT_SUFFIX_LENGTH,
    maskChar = DEFAULT_MASK_CHAR
  } = options || {};

  if (apiKey.length <= prefixLength + suffixLength) {
    return maskChar.repeat(apiKey.length);
  }

  const prefix = apiKey.slice(0, prefixLength);
  const suffix = apiKey.slice(-suffixLength);
  const maskLength = apiKey.length - prefixLength - suffixLength;
  const mask = maskChar.repeat(maskLength);

  return `${prefix}${mask}${suffix}`;
}

export function extractKeyPrefix(apiKey: string): string {
  if (!apiKey) return '';
  const parts = apiKey.split('_');
  if (parts.length >= 2) {
    return `${parts[0]}_`;
  }
  return apiKey.slice(0, 3);
}

export function formatMaskDisplay(apiKey: string): string {
  const masked = maskApiKey(apiKey);
  const prefix = extractKeyPrefix(apiKey);
  return `${prefix}${masked.replace(prefix, '')}`;
}

export function isMaskedValue(value: string): boolean {
  return value.includes(DEFAULT_MASK_CHAR) || value === '***masked***';
}

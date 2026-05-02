export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'STREAM_ERROR'
  | 'PARSE_ERROR'
  | 'UNKNOWN'
  | 'PROXY_CONNECTION_FAILED'
  | 'PROXY_AUTH_FAILED'
  | 'PROXY_TIMEOUT'
  | 'PROXY_PROTOCOL_UNSUPPORTED'
  | 'INVALID_PROXY_CONFIG';

export class APIError extends Error {
  code: ErrorCode;
  retryable: boolean;
  provider?: string;

  constructor(code: ErrorCode, message: string, retryable: boolean = false, provider?: string) {
    super(message);
    this.name = 'APIError';
    this.code = code;
    this.retryable = retryable;
    this.provider = provider;
  }
}

export function classifyError(status: number, body: string): ErrorCode {
  switch (status) {
    case 401: return 'UNAUTHORIZED';
    case 429: return 'RATE_LIMITED';
    case 408: return 'TIMEOUT';
    default:
      if (status >= 500) return 'SERVER_ERROR';
      return 'UNKNOWN';
  }
}

export function isRetryable(code: ErrorCode): boolean {
  return ['RATE_LIMITED', 'TIMEOUT', 'SERVER_ERROR', 'NETWORK_ERROR', 'PROXY_CONNECTION_FAILED', 'PROXY_TIMEOUT'].includes(code);
}

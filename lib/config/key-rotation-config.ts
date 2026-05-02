import { KeyRotationConfig } from '@/types/api-key';

export const KEY_ROTATION_CONFIG: KeyRotationConfig = {
  cooldown: {
    threshold: 3,
    baseCooldownMs: 60_000,
    maxCooldownMs: 3600_000,
    backoffFactor: 2,
  },
  retry: {
    maxRetries: 2,
    retryDelayMs: 500,
    enableRetryOnTimeout: true,
  },
  cache: {
    ttlMs: 30_000,
    maxSize: 100,
  },
  monitoring: {
    successLogSampleRate: 0.1,
    logAllFailures: true,
    retentionDays: 30,
  },
  alerts: {
    enabled: true,
    consecutiveFailureThreshold: 5,
    successRateWarningThreshold: 90,
    successRateCriticalThreshold: 80,
    alertCooldownMs: 300_000,
  },
  recovery: {
    checkIntervalMs: 60_000,
    autoRecover: true,
    probeBeforeRecover: false,
  },
} as const;

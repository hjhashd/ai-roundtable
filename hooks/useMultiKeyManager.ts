"use client";

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  ApiKeyListItem,
  CreateApiKeyRequest,
  UpdateApiKeyRequest,
  FailureLogFilters,
  HealthStatus,
  ProviderHealth,
  Alert,
  ApiCallLog,
} from '@/types/api-key';
import {
  getApiKeys,
  createApiKey,
  updateApiKey,
  deleteApiKey,
  toggleApiKey,
  setPrimaryKey,
  getFailureLogs,
  getHealthStatus,
  getAlerts,
  acknowledgeAlert,
} from '@/lib/db';

interface FailureLogsData {
  logs: ApiCallLog[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  summary: {
    totalFailures: number;
    uniqueProviders: number;
    uniqueApiKeys: number;
    errorTypeDistribution: Record<string, number>;
    avgResponseTime: number;
  };
}

export function useMultiKeyManager() {
  const [keys, setKeys] = useState<ApiKeyListItem[]>([]);
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [failureLogs, setFailureLogs] = useState<FailureLogsData | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadKeys = useCallback(async () => {
    try {
      setError(null);
      const result = await getApiKeys();
      setKeys(result.data);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  const handleCreateKey = useCallback(async (data: CreateApiKeyRequest) => {
    const result = await createApiKey(data);
    await loadKeys();
    return result;
  }, [loadKeys]);

  const handleUpdateKey = useCallback(async (id: string, data: UpdateApiKeyRequest) => {
    await updateApiKey(id, data);
    await loadKeys();
  }, [loadKeys]);

  const handleDeleteKey = useCallback(async (id: string) => {
    await deleteApiKey(id);
    await loadKeys();
  }, [loadKeys]);

  const handleToggleKey = useCallback(async (id: string) => {
    await toggleApiKey(id);
    await loadKeys();
  }, [loadKeys]);

  const handleSetPrimaryKey = useCallback(async (id: string) => {
    await setPrimaryKey(id);
    await loadKeys();
  }, [loadKeys]);

  const loadHealthStatus = useCallback(async () => {
    try {
      const result = await getHealthStatus();
      setHealthStatus(result);
    } catch (err: any) {
      console.error('加载健康状态失败:', err);
    }
  }, []);

  const loadFailureLogs = useCallback(async (filters?: FailureLogFilters) => {
    const result = await getFailureLogs(filters);
    setFailureLogs(result.data);
    return result;
  }, []);

  const loadAlerts = useCallback(async () => {
    try {
      const result = await getAlerts();
      setAlerts(result);
    } catch (err: any) {
      console.error('加载告警失败:', err);
    }
  }, []);

  const handleAcknowledgeAlert = useCallback(async (alertId: string) => {
    await acknowledgeAlert(alertId);
    await loadAlerts();
  }, [loadAlerts]);

  useEffect(() => {
    if (mounted) {
      const init = async () => {
        setLoading(true);
        await Promise.all([
          loadKeys(),
          loadHealthStatus(),
          loadAlerts(),
        ]);
        setLoading(false);
      };
      init();
    }
  }, [mounted, loadKeys, loadHealthStatus, loadAlerts]);

  const keysByProvider = keys.reduce<Record<string, ApiKeyListItem[]>>((acc, key) => {
    if (!acc[key.providerId]) acc[key.providerId] = [];
    acc[key.providerId].push(key);
    return acc;
  }, {});

  return {
    keys,
    keysByProvider,
    healthStatus,
    failureLogs,
    alerts,
    loading,
    error,
    mounted,
    loadKeys,
    createKey: handleCreateKey,
    updateKey: handleUpdateKey,
    deleteKey: handleDeleteKey,
    toggleKey: handleToggleKey,
    setPrimaryKey: handleSetPrimaryKey,
    loadHealthStatus,
    loadFailureLogs,
    loadAlerts,
    acknowledgeAlert: handleAcknowledgeAlert,
  };
}

"use client";
import { useState, useCallback, useEffect } from 'react';
import * as db from '@/lib/db';
import { ProxyConfig } from '@/types/proxy';

export function useProxyConfig() {
  const [globalProxy, setGlobalProxy] = useState<db.ProxyConfigData | null>(null);
  const [providerProxies, setProviderProxies] = useState<db.ProxyConfigData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProxyConfig();
  }, []);

  const loadProxyConfig = async () => {
    try {
      const configs = await db.getAllProxyConfigs();
      const global = configs.find(c => c.configType === 'global') || null;
      const providers = configs.filter(c => c.configType === 'provider');
      setGlobalProxy(global);
      setProviderProxies(providers);
    } catch (e) {
      console.error('Failed to load proxy configs:', e);
    } finally {
      setLoading(false);
    }
  };

  const saveGlobalProxy = useCallback(async (config: Partial<ProxyConfig>) => {
    await db.saveProxyConfig({
      configType: 'global',
      enabled: config.enabled ?? globalProxy?.enabled ?? false,
      protocol: config.protocol ?? globalProxy?.protocol ?? 'http',
      host: config.host ?? globalProxy?.host ?? '127.0.0.1',
      port: config.port ?? globalProxy?.port ?? 10808,
      username: config.username ?? globalProxy?.username,
      password: config.password ?? globalProxy?.password,
      createdAt: globalProxy?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    });
    await loadProxyConfig();
  }, [globalProxy]);

  const saveProviderProxy = useCallback(async (providerId: string, config: Partial<db.ProxyConfigData>) => {
    const existing = providerProxies.find(p => p.targetId === providerId);
    await db.saveProxyConfig({
      configType: 'provider',
      targetId: providerId,
      enabled: config.enabled ?? existing?.enabled ?? false,
      protocol: config.protocol ?? existing?.protocol ?? 'http',
      host: config.host ?? existing?.host ?? '127.0.0.1',
      port: config.port ?? existing?.port ?? 10808,
      username: config.username ?? existing?.username,
      password: config.password ?? existing?.password,
      useGlobalOverride: config.useGlobalOverride ?? existing?.useGlobalOverride ?? false,
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    });
    await loadProxyConfig();
  }, [providerProxies]);

  const toggleGlobalProxy = useCallback(async (enabled: boolean) => {
    await saveGlobalProxy({ enabled });
  }, [saveGlobalProxy]);

  const toggleProviderProxy = useCallback(async (providerId: string, enabled: boolean) => {
    await saveProviderProxy(providerId, { enabled } as Partial<db.ProxyConfigData>);
  }, [saveProviderProxy]);

  const testConnection = useCallback(async (config: {
    protocol: string;
    host: string;
    port: number;
    username?: string;
    password?: string;
  }) => {
    return db.testProxyConnection(config);
  }, []);

  return {
    globalProxy,
    providerProxies,
    loading,
    loadProxyConfig,
    saveGlobalProxy,
    saveProviderProxy,
    toggleGlobalProxy,
    toggleProviderProxy,
    testConnection,
  };
}

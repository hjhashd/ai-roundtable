"use client";
import { useState, useCallback, useEffect } from 'react';
import { ProviderType } from '@/types/provider';
import * as db from '@/lib/db';

export function useProviderConfig() {
  const [apiKeys, setApiKeys] = useState<Partial<Record<ProviderType, string>>>({});
  const [availableModels, setAvailableModels] = useState<Partial<Record<ProviderType, string[]>>>({});
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [activeModels, setActiveModels] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const configs = await db.getAllProviderConfigs();
        const keys: Partial<Record<ProviderType, string>> = {};
        const available: Partial<Record<ProviderType, string[]>> = {};
        const allSelected: string[] = [];
        const allActive: string[] = [];

        configs.forEach(config => {
          keys[config.id] = config.apiKey;
          if (config.availableModels?.length) {
            available[config.id] = config.availableModels;
          }
          if (config.selectedModels?.length) {
            allSelected.push(...config.selectedModels);
          }
          if (config.activeModels?.length) {
            allActive.push(...config.activeModels);
          }
        });

        setApiKeys(keys);
        setAvailableModels(available);
        setSelectedModels([...new Set(allSelected)]);
        setActiveModels([...new Set(allActive)]);
      } catch (e) {
        console.error('Failed to load provider configs:', e);
      } finally {
        setLoading(false);
        setMounted(true);
      }
    };
    loadData();
  }, []);

  const saveProviderData = useCallback(async (
    provider: ProviderType,
    data: Partial<db.ProviderConfigData>
  ) => {
    const existing = await db.getProviderConfig(provider);
    const updated: db.ProviderConfigData = {
      id: provider,
      apiKey: data.apiKey ?? existing?.apiKey ?? '',
      availableModels: data.availableModels ?? existing?.availableModels ?? [],
      selectedModels: data.selectedModels ?? existing?.selectedModels ?? [],
      activeModels: data.activeModels ?? existing?.activeModels ?? [],
      updatedAt: Date.now(),
    };
    await db.saveProviderConfig(updated);
  }, []);

  const setApiKey = useCallback(async (provider: ProviderType, key: string) => {
    setApiKeys(prev => ({ ...prev, [provider]: key }));
    await saveProviderData(provider, { apiKey: key });
  }, [saveProviderData]);

  const removeApiKey = useCallback(async (provider: ProviderType) => {
    setApiKeys(prev => {
      const next = { ...prev };
      delete next[provider];
      return next;
    });
    setAvailableModels(prev => {
      const next = { ...prev };
      delete next[provider];
      return next;
    });
    await db.deleteProviderConfig(provider);
  }, []);

  const hasApiKey = useCallback((provider: ProviderType): boolean => {
    return !!apiKeys[provider];
  }, [apiKeys]);

  const setAvailableModelsForProvider = useCallback(async (provider: ProviderType, models: string[]) => {
    setAvailableModels(prev => ({ ...prev, [provider]: models }));
    const existing = await db.getProviderConfig(provider);
    await saveProviderData(provider, { 
      availableModels: models,
      apiKey: existing?.apiKey ?? '',
    });
  }, [saveProviderData]);

  const toggleModelSelection = useCallback(async (modelId: string) => {
    setSelectedModels(prev => {
      const next = prev.includes(modelId) 
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId];
      return next;
    });
  }, []);

  const selectModels = useCallback(async (modelIds: string[], defaultActive: boolean = true) => {
    setSelectedModels(prev => {
      const newModels = modelIds.filter(id => !prev.includes(id));
      return [...prev, ...newModels];
    });
    
    if (defaultActive) {
      setActiveModels(prev => {
        const newModels = modelIds.filter(id => !prev.includes(id));
        return [...prev, ...newModels];
      });
    }
  }, []);

  const confirmModelSelection = useCallback(async (provider: ProviderType, modelIds: string[]) => {
    // 获取该服务商当前已有的模型，用于计算需要移除的模型
    const existing = await db.getProviderConfig(provider);
    const currentSelected = existing?.selectedModels ?? [];
    const currentActive = existing?.activeModels ?? [];

    // 计算该服务商下应该被移除的模型（在当前已选中但不在新选择列表中的）
    const modelsToRemove = currentSelected.filter(id => !modelIds.includes(id));

    // 从全局 selectedModels 中移除该服务商下被取消选择的模型，并添加新选择的
    setSelectedModels(prev => {
      const withoutRemoved = prev.filter(id => !modelsToRemove.includes(id));
      const newModels = modelIds.filter(id => !withoutRemoved.includes(id));
      return [...withoutRemoved, ...newModels];
    });

    // 从全局 activeModels 中同步移除被取消的模型，并添加新选择的
    setActiveModels(prev => {
      const withoutRemoved = prev.filter(id => !modelsToRemove.includes(id));
      const newModels = modelIds.filter(id => !withoutRemoved.includes(id));
      return [...withoutRemoved, ...newModels];
    });

    // 保存到数据库：直接替换该服务商的 selectedModels 和 activeModels
    await saveProviderData(provider, {
      apiKey: existing?.apiKey ?? '',
      availableModels: existing?.availableModels ?? [],
      selectedModels: modelIds,
      activeModels: modelIds,
    });
  }, [saveProviderData]);

  const toggleModelActive = useCallback(async (modelId: string) => {
    setActiveModels(prev => {
      const next = prev.includes(modelId)
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId];
      return next;
    });
  }, []);

  const setActiveModelList = useCallback(async (modelIds: string[]) => {
    setActiveModels(modelIds);
  }, []);

  const isModelSelected = useCallback((modelId: string): boolean => {
    return selectedModels.includes(modelId);
  }, [selectedModels]);

  const isModelActive = useCallback((modelId: string): boolean => {
    return activeModels.includes(modelId);
  }, [activeModels]);

  const getAvailableModelsForProvider = useCallback((provider: ProviderType): string[] => {
    return availableModels[provider] || [];
  }, [availableModels]);

  return {
    apiKeys,
    setApiKey,
    removeApiKey,
    hasApiKey,
    mounted,
    loading,
    availableModels,
    setAvailableModelsForProvider,
    getAvailableModelsForProvider,
    selectedModels,
    selectModels,
    confirmModelSelection,
    toggleModelSelection,
    isModelSelected,
    activeModels,
    setActiveModelList,
    toggleModelActive,
    isModelActive,
  };
}

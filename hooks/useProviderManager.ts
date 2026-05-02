"use client";
import { useState, useCallback, useEffect } from 'react';
import * as db from '@/lib/db';
import { AIModel } from '@/types/chat';

function deriveColorForProvider(providerId: string): { color: string; bgColor: string; borderColor: string } {
  const colors = [
    { color: '#b45309', bgColor: '#fffbeb', borderColor: '#fde68a' },
    { color: '#be185d', bgColor: '#fdf2f8', borderColor: '#fbcfe8' },
    { color: '#1d4ed8', bgColor: '#eff6ff', borderColor: '#bfdbfe' },
    { color: '#047857', bgColor: '#ecfdf5', borderColor: '#a7f3d0' },
    { color: '#6d28d9', bgColor: '#f5f3ff', borderColor: '#ddd6fe' },
    { color: '#b91c1c', bgColor: '#fef2f2', borderColor: '#fecaca' },
    { color: '#0e7490', bgColor: '#ecfeff', borderColor: '#cffafe' },
    { color: '#854d0e', bgColor: '#fefce8', borderColor: '#fef08a' },
  ];
  let hash = 0;
  for (let i = 0; i < providerId.length; i++) {
    hash = ((hash << 5) - hash) + providerId.charCodeAt(i);
    hash |= 0;
  }
  return colors[Math.abs(hash) % colors.length];
}

export function useProviderManager() {
  const [customProviders, setCustomProviders] = useState<db.CustomProviderData[]>([]);
  const [customModels, setCustomModels] = useState<AIModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllProviders();
  }, []);

  const loadAllProviders = async () => {
    try {
      const providers = await db.getAllCustomProviders();
      setCustomProviders(providers);
      const models: AIModel[] = [];
      providers.forEach(p => {
        if (p.enabled && p.models) {
          p.models.forEach((m: any) => {
            const colors = deriveColorForProvider(p.id);
            models.push({
              id: m.id,
              name: m.name || m.id,
              provider: p.id as any,
              ...colors,
              description: m.description,
            });
          });
        }
      });
      setCustomModels(models);
    } catch (e) {
      console.error('Failed to load custom providers:', e);
    } finally {
      setLoading(false);
    }
  };

  const addProvider = useCallback(async (data: Omit<db.CustomProviderData, 'createdAt' | 'updatedAt'>) => {
    await db.createCustomProvider(data);
    await loadAllProviders();
  }, []);

  const updateProvider = useCallback(async (id: string, data: Partial<db.CustomProviderData>) => {
    await db.updateCustomProvider(id, { ...data, updatedAt: Date.now() });
    await loadAllProviders();
  }, []);

  const deleteProvider = useCallback(async (id: string) => {
    await db.deleteCustomProvider(id);
    await loadAllProviders();
  }, []);

  return {
    customProviders,
    customModels,
    loading,
    loadAllProviders,
    addProvider,
    updateProvider,
    deleteProvider,
  };
}

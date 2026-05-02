"use client";
import React from 'react';
import { useChat } from '@/contexts/ChatContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useProviderConfig } from '@/hooks/useProviderConfig';
import { SUPPORTED_MODELS } from '@/constants';
import { cn } from '@/lib/utils';
import { Check, Lock, AlertCircle } from 'lucide-react';
import { ProviderType } from '@/types/chat';
import Link from 'next/link';

const PROVIDER_GROUPS: Record<ProviderType, string> = {
  gemini: 'Google Gemini',
  deepseek: 'DeepSeek',
  kimi: 'Kimi (Moonshot)',
  siliconflow: 'SiliconFlow',
};

export const ModelSelector: React.FC = () => {
  const { activeModels, setModels } = useChat();
  const { t } = useLanguage();
  const { apiKeys, activeModels: configuredActiveModels, mounted, loading, availableModels } = useProviderConfig();

  const getModelInfo = (modelId: string) => {
    const predefined = SUPPORTED_MODELS.find(m => m.id === modelId);
    if (predefined) return predefined;

    let provider: ProviderType = 'siliconflow';
    for (const [p, models] of Object.entries(availableModels)) {
      if (models.includes(modelId)) {
        provider = p as ProviderType;
        break;
      }
    }

    const providerColors: Record<ProviderType, { color: string; bgColor: string; borderColor: string }> = {
      gemini: { color: '#15803d', bgColor: '#f0fdf4', borderColor: '#bbf7d0' },
      deepseek: { color: '#0369a1', bgColor: '#f0f9ff', borderColor: '#bae6fd' },
      kimi: { color: '#7c3aed', bgColor: '#f5f3ff', borderColor: '#ddd6fe' },
      siliconflow: { color: '#c2410c', bgColor: '#fff7ed', borderColor: '#fed7aa' },
    };

    const name = modelId.split('/').pop() || modelId;

    return {
      id: modelId,
      name,
      provider,
      color: providerColors[provider]?.color || '#57606a',
      bgColor: providerColors[provider]?.bgColor || '#f3f4f6',
      borderColor: providerColors[provider]?.borderColor || '#e5e7eb',
      description: `${provider} model`,
    };
  };

  const displayModels = configuredActiveModels.map(id => getModelInfo(id));

  const toggleModel = (modelId: string) => {
    const currentIds = activeModels.map(m => m.id);
    if (currentIds.includes(modelId)) {
      setModels(currentIds.filter(id => id !== modelId));
    } else {
      setModels([...currentIds, modelId]);
    }
  };

  const hasProviderKey = (provider: ProviderType): boolean => !!apiKeys[provider];

  const providers = Object.keys(PROVIDER_GROUPS) as ProviderType[];

  const groupedDisplayModels = providers.reduce((acc, provider) => {
    const models = displayModels.filter(m => m.provider === provider);
    if (models.length > 0) {
      acc[provider] = models;
    }
    return acc;
  }, {} as Record<ProviderType, typeof displayModels>);

  if (!mounted || loading) {
    return (
      <div className="flex flex-col gap-3">
        <div className="h-4 w-32 bg-[#f6f8fa] rounded animate-pulse" />
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-8 w-24 bg-[#f6f8fa] rounded-full animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (displayModels.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-bold text-[#57606a] uppercase tracking-wider ml-1">
          {t.expertPanelists} (0)
        </span>
        <div className="flex items-center gap-2 px-3 py-2 bg-[#fff8f8] border border-[#ffd8d8] rounded-lg">
          <AlertCircle size={14} className="text-[#cf222e]" />
          <span className="text-[12px] text-[#57606a]">{t.noActiveModels}</span>
          <Link 
            href="/settings/api-keys" 
            className="text-[12px] text-[#0969da] hover:underline font-medium ml-1"
          >
            {t.configureNow}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[11px] font-bold text-[#57606a] uppercase tracking-wider ml-1">
        {t.expertPanelists} ({activeModels.length})
      </span>
      
      {Object.entries(groupedDisplayModels).map(([provider, models]) => {
        const providerType = provider as ProviderType;
        const isConfigured = hasProviderKey(providerType);

        return (
          <div key={provider} className="space-y-1">
            <div className="flex items-center gap-1.5 px-1">
              {!isConfigured && <Lock size={10} className="text-[#cf222e]" />}
              <span className={cn(
                "text-[10px] font-semibold uppercase tracking-wider",
                isConfigured ? "text-[#57606a]" : "text-[#cf222e]"
              )}>
                {PROVIDER_GROUPS[providerType]}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {models.map(model => {
                const isActive = activeModels.some(m => m.id === model.id);
                const canSelect = isConfigured;

                return (
                  <button
                    key={model.id}
                    onClick={() => canSelect && toggleModel(model.id)}
                    disabled={!canSelect}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all text-sm font-medium",
                      isActive 
                        ? "bg-white shadow-sm" 
                        : !canSelect
                          ? "bg-transparent text-gray-300 border-dashed border-gray-200 cursor-not-allowed"
                          : "bg-transparent text-gray-500 border-dashed border-gray-300 hover:bg-gray-50"
                    )}
                    style={isActive ? { borderColor: model.color, color: model.color } : {}}
                  >
                    {isActive && <Check size={14} />}
                    {model.name}
                    {!canSelect && <Lock size={10} />}
                    {!isActive && canSelect && <span className="text-[10px] opacity-70">{t.add}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

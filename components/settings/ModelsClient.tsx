"use client";

import React, { useEffect, useState } from "react";
import { SUPPORTED_MODELS } from "@/constants";
import { useProviderConfig } from "@/hooks/useProviderConfig";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { Check, AlertCircle } from "lucide-react";
import { ProviderType } from "@/types/chat";
import * as db from "@/lib/db";

export default function ModelsClient() {
  const { 
    selectedModels, 
    activeModels, 
    toggleModelActive, 
    mounted,
    loading,
    apiKeys,
    availableModels,
  } = useProviderConfig();
  const { t } = useLanguage();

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

  const filteredModels = selectedModels.map(id => getModelInfo(id));

  const groupedModels = filteredModels.reduce((acc, model) => {
    if (!acc[model.provider]) {
      acc[model.provider] = [];
    }
    acc[model.provider].push(model);
    return acc;
  }, {} as Record<ProviderType, typeof filteredModels>);

  const providerNames: Record<ProviderType, string> = {
    gemini: "Google Gemini",
    deepseek: "DeepSeek",
    kimi: "Kimi",
    siliconflow: "SiliconFlow",
  };

  const handleToggleActive = async (modelId: string, provider: ProviderType) => {
    const newActiveState = !activeModels.includes(modelId);
    
    toggleModelActive(modelId);
    
    const config = await db.getProviderConfig(provider);
    if (config) {
      let newActiveModels: string[];
      if (newActiveState) {
        newActiveModels = [...new Set([...config.activeModels, modelId])];
      } else {
        newActiveModels = config.activeModels.filter(id => id !== modelId);
      }
      await db.saveProviderConfig({
        ...config,
        activeModels: newActiveModels,
      });
    }
  };

  if (!mounted || loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (selectedModels.length === 0) {
    return (
      <div className="bg-white border border-[#d0d7de] rounded-lg p-8 text-center">
        <AlertCircle size={32} className="mx-auto mb-3 text-[#8c959f]" />
        <h3 className="text-sm font-semibold text-[#24292f] mb-2">
          {t.noModelsSelected}
        </h3>
        <p className="text-[12px] text-[#57606a]">
          {t.noModelsSelectedDescription}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#f6f8fa] border border-[#d0d7de] rounded-lg px-4 py-3">
        <p className="text-[12px] text-[#57606a]">
          {t.modelsPageHint}
        </p>
      </div>

      {Object.entries(groupedModels).map(([provider, models]) => {
        const providerType = provider as ProviderType;
        const hasKey = !!apiKeys[providerType];
        return (
          <div
            key={provider}
            className="bg-white border border-[#d0d7de] rounded-lg overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#f6f8fa] border-b border-[#d0d7de] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: models[0]?.color || "#57606a" }}
                />
                <span className="text-sm font-semibold text-[#24292f]">
                  {providerNames[providerType] || provider}
                </span>
                <span className="text-[11px] text-[#8c959f]">
                  ({models.length} {t.models})
                </span>
              </div>
              {!hasKey && (
                <span className="text-[11px] text-[#cf222e] font-medium">
                  {t.apiKeyNotConfigured}
                </span>
              )}
            </div>
            <div className="divide-y divide-[#d0d7de]/50">
              {models.map((model) => {
                const isActive = activeModels.includes(model.id);
                const isDisabled = !hasKey;

                return (
                  <div
                    key={model.id}
                    onClick={() => !isDisabled && handleToggleActive(model.id, providerType)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 transition-all",
                      isDisabled
                        ? "opacity-50 cursor-not-allowed"
                        : "cursor-pointer hover:bg-[#f6f8fa]"
                    )}
                  >
                    <div
                      className={cn(
                        "w-5 h-5 rounded border flex items-center justify-center transition-all",
                        isActive
                          ? "bg-[#2da44e] border-[#2da44e]"
                          : "border-[#d0d7de] bg-white"
                      )}
                    >
                      {isActive && <Check size={12} className="text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-[#24292f]">
                        {model.name}
                      </div>
                      <div className="text-[11px] text-[#8c959f]">
                        {model.description}
                      </div>
                    </div>
                    <div className="text-[10px] text-[#8c959f] font-mono">
                      {model.id}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

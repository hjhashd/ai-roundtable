"use client";

import React from "react";
import { ProviderType } from "@/types/chat";
import { ApiKeyManager } from "./ApiKeyManager";
import { useProviderConfig } from "@/hooks/useProviderConfig";

const PROVIDER_DISPLAY_NAMES: Record<ProviderType, string> = {
  gemini: "Google Gemini",
  deepseek: "DeepSeek",
  kimi: "Kimi (Moonshot)",
  siliconflow: "SiliconFlow",
};

const PROVIDER_DESCRIPTIONS: Record<ProviderType, string> = {
  gemini: "Google multimodal AI models",
  deepseek: "DeepSeek chat and reasoning models",
  kimi: "Moonshot long-context models",
  siliconflow: "SiliconFlow model aggregation platform",
};

export default function ApiKeysClient() {
  const { 
    apiKeys, 
    setApiKey, 
    removeApiKey, 
    mounted,
    loading,
    availableModels,
    setAvailableModelsForProvider,
    selectedModels,
    confirmModelSelection,
  } = useProviderConfig();

  if (!mounted || loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-40 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {(
        ["gemini", "deepseek", "kimi", "siliconflow"] as ProviderType[]
      ).map((provider) => (
        <ApiKeyManager
          key={provider}
          provider={provider}
          displayName={PROVIDER_DISPLAY_NAMES[provider]}
          description={PROVIDER_DESCRIPTIONS[provider]}
          apiKey={apiKeys[provider] || ""}
          onSave={setApiKey}
          onRemove={removeApiKey}
          availableModels={availableModels[provider] || []}
          selectedModels={selectedModels}
          onConfirmSelection={confirmModelSelection}
          onSetAvailableModels={setAvailableModelsForProvider}
        />
      ))}
    </div>
  );
}

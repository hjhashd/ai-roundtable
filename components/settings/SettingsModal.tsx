"use client";
import React from 'react';
import { ProviderType } from '@/types/chat';
import { ApiKeyManager } from './ApiKeyManager';
import { useProviderConfig } from '@/hooks/useProviderConfig';
import { X, Settings } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PROVIDER_DISPLAY_NAMES: Record<ProviderType, string> = {
  gemini: 'Google Gemini',
  deepseek: 'DeepSeek',
  kimi: 'Kimi (Moonshot)',
  siliconflow: 'SiliconFlow',
};

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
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

  if (!isOpen) return null;

  if (!mounted || loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="absolute inset-0 bg-black/30" onClick={onClose} />
        <div className="relative bg-[#f6f8fa] rounded-xl shadow-xl w-full max-w-lg mx-4 p-6">
          <div className="animate-pulse space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-[#eaeef2] rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-[#f6f8fa] rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto border border-[#d0d7de]">
        <div className="sticky top-0 bg-[#f6f8fa] border-b border-[#d0d7de] px-6 py-4 flex items-center justify-between rounded-t-xl">
          <div className="flex items-center gap-2">
            <Settings size={18} className="text-[#57606a]" />
            <h2 className="text-lg font-bold text-[#24292f]">Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#57606a] hover:text-[#24292f] rounded hover:bg-[#eaeef2]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-1.5">
          <p className="text-sm text-[#57606a] mb-4">
            Configure API keys for each service provider to enable their models in the roundtable discussion.
          </p>

          <div className="space-y-4">
            {(['gemini', 'deepseek', 'kimi', 'siliconflow'] as ProviderType[]).map(provider => (
              <ApiKeyManager
                key={provider}
                provider={provider}
                displayName={PROVIDER_DISPLAY_NAMES[provider]}
                apiKey={apiKeys[provider] || ''}
                onSave={setApiKey}
                onRemove={removeApiKey}
                availableModels={availableModels[provider] || []}
                selectedModels={selectedModels}
                onConfirmSelection={confirmModelSelection}
                onSetAvailableModels={setAvailableModelsForProvider}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

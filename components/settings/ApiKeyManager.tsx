"use client";
import React, { useState } from 'react';
import { ProviderType } from '@/types/chat';
import { useLanguage } from '@/contexts/LanguageContext';
import { Key, Eye, EyeOff, Check, Loader2, X, ChevronDown, ChevronUp } from 'lucide-react';
import { SUPPORTED_MODELS } from '@/constants';

interface ApiKeyManagerProps {
  provider: ProviderType;
  displayName: string;
  description?: string;
  apiKey: string;
  onSave: (provider: ProviderType, key: string) => Promise<void>;
  onRemove: (provider: ProviderType) => Promise<void>;
  availableModels: string[];
  selectedModels: string[];
  onConfirmSelection: (provider: ProviderType, modelIds: string[]) => Promise<void>;
  onSetAvailableModels: (provider: ProviderType, models: string[]) => Promise<void>;
}

export const ApiKeyManager: React.FC<ApiKeyManagerProps> = ({
  provider,
  displayName,
  description,
  apiKey,
  onSave,
  onRemove,
  availableModels,
  selectedModels,
  onConfirmSelection,
  onSetAvailableModels,
}) => {
  const { t } = useLanguage();
  const [keyValue, setKeyValue] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[]>([]);
  const [tempSelectedModels, setTempSelectedModels] = useState<string[]>([]);

  const hasExistingKey = !!apiKey;

  const handleSave = async () => {
    if (keyValue.trim()) {
      await onSave(provider, keyValue.trim());
      setKeyValue('');
    }
  };

  const handleTest = async () => {
    const keyToTest = hasExistingKey ? apiKey : keyValue.trim();
    if (!keyToTest) return;

    setIsTesting(true);
    setTestResult(null);
    setFetchedModels([]);
    setShowModelSelector(false);

    try {
      const response = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey: keyToTest }),
      });
      const data = await response.json();
      
      if (data.valid) {
        setTestResult('success');
        if (data.models && data.models.length > 0) {
          setFetchedModels(data.models);
          await onSetAvailableModels(provider, data.models);
          const providerSelectedModels = selectedModels.filter(m => data.models.includes(m));
          setTempSelectedModels(providerSelectedModels);
          setShowModelSelector(true);
        }
      } else {
        setTestResult('error');
      }
    } catch {
      setTestResult('error');
    } finally {
      setIsTesting(false);
    }
  };

  const handleRemove = async () => {
    await onRemove(provider);
    setTestResult(null);
    setFetchedModels([]);
    setShowModelSelector(false);
    setTempSelectedModels([]);
  };

  const toggleTempModel = (modelId: string) => {
    setTempSelectedModels(prev => 
      prev.includes(modelId)
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId]
    );
  };

  const handleSelectAll = () => {
    setTempSelectedModels([...fetchedModels]);
  };

  const handleSelectNone = () => {
    setTempSelectedModels([]);
  };

  const handleConfirm = async () => {
    if (tempSelectedModels.length > 0) {
      await onConfirmSelection(provider, tempSelectedModels);
      setShowModelSelector(false);
    }
  };

  const providerSupportedModels = SUPPORTED_MODELS.filter(m => m.provider === provider);
  
  const displayModels = fetchedModels.length > 0 
    ? fetchedModels 
    : availableModels.length > 0 
      ? availableModels 
      : providerSupportedModels.map(m => m.id);

  const getModelName = (modelId: string) => {
    const model = providerSupportedModels.find(m => m.id === modelId);
    return model?.name || modelId;
  };

  return (
    <div className="bg-white border border-[#d0d7de] rounded-lg overflow-hidden">
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Key size={16} className="text-[#57606a]" />
            <span className="text-sm font-semibold text-[#24292f]">{displayName}</span>
            {hasExistingKey && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#2da44e] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2da44e]" />
                {t.configured}
              </span>
            )}
            {testResult === 'success' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#2da44e]">
                <Check size={12} /> {t.valid}
              </span>
            )}
            {testResult === 'error' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#cf222e]">
                <X size={12} /> {t.invalid}
              </span>
            )}
          </div>
          {hasExistingKey && (
            <button
              onClick={handleRemove}
              className="text-[11px] text-[#cf222e] hover:underline font-medium"
            >
              {t.remove}
            </button>
          )}
        </div>
        {description && (
          <p className="text-[11px] text-[#8c959f] mb-3">{description}</p>
        )}

        {hasExistingKey ? (
          <div className="flex items-center gap-2">
            <div className="flex-1 px-3 py-2 bg-[#f6f8fa] rounded border border-[#d0d7de] text-sm text-[#57606a] font-mono">
              {showKey ? apiKey : apiKey.slice(0, 8) + '••••••••••••••••'}
            </div>
            <button
              onClick={() => setShowKey(!showKey)}
              className="p-2 text-[#57606a] hover:text-[#24292f] rounded hover:bg-[#f6f8fa]"
              title={showKey ? t.hide : t.show}
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={keyValue}
                onChange={(e) => setKeyValue(e.target.value)}
                placeholder={t.enterApiKey}
                className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded focus:outline-none focus:ring-2 focus:ring-[#0969da]/20 focus:border-[#0969da]"
              />
              <button
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#57606a]"
                title={showKey ? t.hide : t.show}
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <button
              onClick={handleSave}
              disabled={!keyValue.trim()}
              className="px-3 py-2 bg-[#2da44e] text-white rounded text-sm font-semibold hover:bg-[#2c974b] disabled:opacity-50 transition-all"
            >
              {t.save}
            </button>
          </div>
        )}

        <div className="mt-3 flex justify-start">
          <button
            onClick={handleTest}
            disabled={!hasExistingKey && !keyValue.trim() || isTesting}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#57606a] border border-[#d0d7de] rounded hover:bg-[#f6f8fa] disabled:opacity-50 transition-all"
          >
            {isTesting ? (
              <Loader2 key="loader" size={14} className="animate-spin" />
            ) : (
              <Check key="check" size={14} />
            )}
            <span>{t.testConnection}</span>
          </button>
        </div>
      </div>

      {showModelSelector && fetchedModels.length > 0 && (
        <div className="border-t border-[#d0d7de]">
          <button
            onClick={() => setShowModelSelector(!showModelSelector)}
            className="w-full px-4 py-2 flex items-center justify-between bg-[#f6f8fa] hover:bg-[#eaeef2] transition-colors"
          >
            <span className="text-[12px] font-semibold text-[#24292f]">
              {t.availableModels} ({tempSelectedModels.length}/{fetchedModels.length} {t.selected})
            </span>
            <ChevronDown size={14} />
          </button>
          
          <div className="p-3 border-t border-[#d0d7de]/50">
            <div className="flex gap-2 mb-3">
              <button
                onClick={handleSelectAll}
                className="text-[11px] px-2 py-1 text-[#0969da] hover:bg-[#0969da]/10 rounded font-medium"
              >
                {t.selectAll}
              </button>
              <button
                onClick={handleSelectNone}
                className="text-[11px] px-2 py-1 text-[#57606a] hover:bg-[#f6f8fa] rounded font-medium"
              >
                {t.selectNone}
              </button>
            </div>
            
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {fetchedModels.map((modelId) => {
                const isSelected = tempSelectedModels.includes(modelId);
                return (
                  <label
                    key={modelId}
                    className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#f6f8fa] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleTempModel(modelId)}
                      className="w-4 h-4 rounded border-[#d0d7de] text-[#2da44e] focus:ring-[#0969da]/20"
                    />
                    <span className="text-[12px] text-[#24292f]">{getModelName(modelId)}</span>
                    <span className="text-[10px] text-[#8c959f] font-mono">{modelId}</span>
                  </label>
                );
              })}
            </div>

            <div className="mt-3 pt-3 border-t border-[#d0d7de]/50 flex justify-end gap-2">
              <button
                onClick={() => setShowModelSelector(false)}
                className="px-3 py-1.5 text-[12px] font-semibold text-[#57606a] border border-[#d0d7de] rounded hover:bg-[#f6f8fa]"
              >
                {t.cancel}
              </button>
              <button
                onClick={handleConfirm}
                disabled={tempSelectedModels.length === 0}
                className="px-3 py-1.5 text-[12px] font-semibold text-white bg-[#2da44e] rounded hover:bg-[#2c974b] disabled:opacity-50"
              >
                {t.confirm} ({tempSelectedModels.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

"use client";

import React, { useState } from "react";
import { X, Eye, EyeOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddProviderModalProps {
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
}

export default function AddProviderModal({ onClose, onSubmit }: AddProviderModalProps) {
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [protocol, setProtocol] = useState<'openai-compatible' | 'gemini'>('openai-compatible');
  const [modelInput, setModelInput] = useState('');
  const [modelIds, setModelIds] = useState<string[]>([]);
  const [showKey, setShowKey] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [validating, setValidating] = useState(false);
  const [validateResult, setValidateResult] = useState<{ valid: boolean; models: string[]; error?: string } | null>(null);

  const handleAddModel = () => {
    const trimmed = modelInput.trim();
    if (trimmed && !modelIds.includes(trimmed)) {
      setModelIds([...modelIds, trimmed]);
      setModelInput('');
    }
  };

  const handleRemoveModel = (id: string) => {
    setModelIds(modelIds.filter(m => m !== id));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddModel();
    }
  };

  const handleValidate = async () => {
    if (!baseUrl || !apiKey) {
      setValidateResult({ valid: false, models: [], error: '请先填写 Base URL 和 API Key' });
      return;
    }
    setValidating(true);
    setValidateResult(null);
    try {
      const res = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'custom_test',
          apiKey,
          baseUrl,
          protocol,
        }),
      });
      const data = await res.json();
      setValidateResult(data);
      if (data.valid && data.models?.length > 0) {
        const newModels = data.models.filter((m: string) => !modelIds.includes(m));
        if (newModels.length > 0) {
          setModelIds([...modelIds, ...newModels]);
        }
      }
    } catch (e: any) {
      setValidateResult({ valid: false, models: [], error: e.message || '验证失败' });
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !displayName || !baseUrl || !apiKey) {
      setError('请填写所有必填字段');
      return;
    }
    if (modelIds.length === 0) {
      setError('请至少添加一个模型');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        id: `custom_${name}`,
        name,
        displayName,
        baseUrl,
        apiKey,
        protocol,
        models: modelIds.map(id => ({ id, name: id })),
        enabled: true,
        useProxy: false,
        proxyEnabled: false,
      });
    } catch (e: any) {
      setError(e.message || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const validateUrl = (url: string) => {
    try {
      const u = new URL(url);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const id = `custom_${name}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-[#d0d7de]">
          <h2 className="text-lg font-semibold text-[#24292f]">新增供应商</h2>
          <button onClick={onClose} className="text-[#57606a] hover:text-[#24292f] p-1 rounded">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#24292f] mb-1">供应商名称 *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
              placeholder="my-provider"
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            />
            {name && (
              <p className="text-xs text-[#57606a] mt-1">ID: {id}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#24292f] mb-1">显示名称 *</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="My AI Provider"
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#24292f] mb-1">Base URL *</label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.example.com/v1"
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            />
            {baseUrl && !validateUrl(baseUrl) && (
              <p className="text-xs text-[#cf222e] mt-1">请输入有效的 HTTPS URL</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#24292f] mb-1">API Key *</label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full px-3 py-2 pr-10 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#57606a] hover:text-[#24292f]"
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#24292f] mb-1">API 协议</label>
            <select
              value={protocol}
              onChange={(e) => setProtocol(e.target.value as any)}
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            >
              <option value="openai-compatible">OpenAI Compatible</option>
              <option value="gemini">Google Gemini</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-[#24292f]">支持模型 *</label>
              <button
                type="button"
                onClick={handleValidate}
                disabled={validating || !baseUrl || !apiKey}
                className="text-xs text-[#0969da] hover:text-[#0550ae] disabled:opacity-50 flex items-center gap-1"
              >
                {validating && <Loader2 size={12} className="animate-spin" />}
                从 API 获取模型
              </button>
            </div>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入模型 ID 后按回车添加"
                className="flex-1 px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
              />
              <button
                type="button"
                onClick={handleAddModel}
                className="px-3 py-2 border border-[#d0d7de] text-sm rounded-md hover:bg-[#f6f8fa]"
              >
                添加
              </button>
            </div>
            {modelIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {modelIds.map((id) => (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-[#ddf4ff] text-[#0969da] text-xs rounded-md border border-[#54aeff]/30"
                  >
                    {id}
                    <button
                      type="button"
                      onClick={() => handleRemoveModel(id)}
                      className="hover:text-[#cf222e]"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {validateResult && (
              <p className={cn(
                "text-xs mt-2",
                validateResult.valid ? "text-[#2da44e]" : "text-[#cf222e]"
              )}>
                {validateResult.valid
                  ? `验证成功，获取到 ${validateResult.models.length} 个模型`
                  : `验证失败: ${validateResult.error || '未知错误'}`}
              </p>
            )}
          </div>

          {error && (
            <div className="p-3 bg-[#fff1f0] border border-[#ffa39e] rounded-md">
              <p className="text-sm text-[#cf222e]">{error}</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-[#d0d7de]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#d0d7de] text-[#24292f] text-sm font-medium rounded-md hover:bg-[#f6f8fa]"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[#2da44e] text-white text-sm font-medium rounded-md hover:bg-[#2c974b] disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              提交
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

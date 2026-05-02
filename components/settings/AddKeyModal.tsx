"use client";

import React, { useState } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';
import { CreateApiKeyRequest } from '@/types/api-key';

interface AddKeyModalProps {
  providerId: string;
  providerName: string;
  onClose: () => void;
  onSubmit: (data: CreateApiKeyRequest) => Promise<void>;
}

export default function AddKeyModal({
  providerId,
  providerName,
  onClose,
  onSubmit,
}: AddKeyModalProps) {
  const [keyName, setKeyName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [weight, setWeight] = useState(100);
  const [notes, setNotes] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim() || !apiKey.trim()) {
      setError('请填写密钥名称和 API Key');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        providerId,
        keyName: keyName.trim(),
        apiKey: apiKey.trim(),
        weight,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || '添加失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#d0d7de]">
          <h2 className="text-sm font-semibold text-[#24292f]">
            添加密钥 - {providerName}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-[#57606a] hover:text-[#24292f] rounded hover:bg-[#f6f8fa]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">
              密钥名称
            </label>
            <input
              type="text"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="例如: production-key, backup-key-1"
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/20 focus:border-[#0969da]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">
              API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="请输入 API Key"
                className="w-full px-3 py-2 pr-10 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/20 focus:border-[#0969da]"
                required
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#57606a]"
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57606a] mb-1">
                权重 (默认100)
              </label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(parseInt(e.target.value) || 100)}
                min={1}
                max={1000}
                className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/20 focus:border-[#0969da]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">
              备注 (可选)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="备注信息..."
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/20 focus:border-[#0969da]"
            />
          </div>

          {error && (
            <div className="text-xs text-[#cf222e] bg-[#fff1f0] px-3 py-2 rounded border border-[#ffb0b0]">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#57606a] border border-[#d0d7de] rounded-md hover:bg-[#f6f8fa]"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2da44e] rounded-md hover:bg-[#2c974b] disabled:opacity-50"
            >
              {submitting ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

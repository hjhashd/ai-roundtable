"use client";

import React, { useState } from "react";
import { Trash2, Edit3, Server, Check, X, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProviderCardProps {
  provider: {
    id: string;
    name: string;
    displayName: string;
    baseUrl: string;
    apiKey: string;
    protocol: string;
    models: any[];
    enabled: boolean;
    useProxy: boolean;
    proxyEnabled: boolean;
  };
  onUpdate: (data: any) => void;
  onDelete: () => void;
}

export default function ProviderCard({ provider, onUpdate, onDelete }: ProviderCardProps) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(provider.displayName);
  const [editBaseUrl, setEditBaseUrl] = useState(provider.baseUrl);
  const [editApiKey, setEditApiKey] = useState(provider.apiKey);
  const [showKey, setShowKey] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSave = () => {
    onUpdate({
      displayName: editName,
      baseUrl: editBaseUrl,
      apiKey: editApiKey,
    });
    setEditing(false);
  };

  const maskedKey = provider.apiKey
    ? provider.apiKey.length > 8
      ? `${provider.apiKey.slice(0, 4)}...${provider.apiKey.slice(-4)}`
      : '****'
    : '';

  return (
    <div className="bg-white rounded-lg border border-[#d0d7de] p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#8250df]/10 flex items-center justify-center">
            <Server size={20} className="text-[#8250df]" />
          </div>
          <div>
            {editing ? (
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="text-sm font-semibold border border-[#d0d7de] rounded px-2 py-1"
              />
            ) : (
              <h3 className="text-sm font-semibold text-[#24292f]">{provider.displayName}</h3>
            )}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-[#57606a] font-mono">{provider.id}</span>
              <span className={cn(
                "px-2 py-0.5 text-[10px] font-medium rounded-full",
                provider.enabled
                  ? "bg-[#dafbe1] text-[#1a7f37]"
                  : "bg-[#f6f8fa] text-[#57606a]"
              )}>
                {provider.enabled ? '启用' : '禁用'}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-[#f6f8fa] text-[#57606a]">
                {provider.protocol}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <button onClick={handleSave} className="p-1.5 text-[#2da44e] hover:bg-[#dafbe1] rounded" title="保存">
                <Check size={16} />
              </button>
              <button onClick={() => setEditing(false)} className="p-1.5 text-[#57606a] hover:bg-[#f6f8fa] rounded" title="取消">
                <X size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setEditName(provider.displayName);
                  setEditBaseUrl(provider.baseUrl);
                  setEditApiKey(provider.apiKey);
                  setEditing(true);
                }}
                className="p-1.5 text-[#57606a] hover:text-[#24292f] hover:bg-[#f6f8fa] rounded"
                title="编辑"
              >
                <Edit3 size={14} />
              </button>
              {confirmDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => { onDelete(); setConfirmDelete(false); }}
                    className="px-2 py-1 text-xs font-medium text-white bg-[#cf222e] rounded hover:bg-[#a40e26]"
                  >
                    确认
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1 text-xs font-medium text-[#57606a] border border-[#d0d7de] rounded hover:bg-[#f6f8fa]"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="p-1.5 text-[#cf222e] hover:bg-[#fff1f0] rounded"
                  title="删除"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {editing && (
        <div className="mt-4 space-y-3 pt-4 border-t border-[#d0d7de]">
          <div>
            <label className="text-xs text-[#57606a]">Base URL</label>
            <input
              type="url"
              value={editBaseUrl}
              onChange={(e) => setEditBaseUrl(e.target.value)}
              className="w-full mt-1 px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30"
            />
          </div>
          <div>
            <label className="text-xs text-[#57606a]">API Key</label>
            <div className="relative mt-1">
              <input
                type={showKey ? "text" : "password"}
                value={editApiKey}
                onChange={(e) => setEditApiKey(e.target.value)}
                className="w-full px-3 py-2 pr-10 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30"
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
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-[#d0d7de] flex items-center gap-6 text-xs text-[#57606a]">
        <span>Base URL: <code className="text-[#0550ae] bg-[#f6f8fa] px-1 rounded">{provider.baseUrl}</code></span>
        <span>API Key: {maskedKey}</span>
        <span>模型数: {provider.models?.length || 0}</span>
      </div>
    </div>
  );
}

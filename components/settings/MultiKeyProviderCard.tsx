"use client";

import React, { useState } from 'react';
import {
  Key, Plus, Star, Power, PowerOff, Trash2, ChevronDown, ChevronRight, AlertCircle
} from 'lucide-react';
import { ApiKeyListItem } from '@/types/api-key';
import { cn } from '@/lib/utils';

interface MultiKeyProviderCardProps {
  providerId: string;
  providerName: string;
  keys: ApiKeyListItem[];
  onAddKey: (providerId: string) => void;
  onToggleKey: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onDeleteKey: (id: string) => void;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  healthy: { label: '健康', color: '#2da44e', bgColor: '#dafbe1' },
  cooled_down: { label: '冷却中', color: '#bf8700', bgColor: '#fff8c5' },
  disabled: { label: '已禁用', color: '#57606a', bgColor: '#f6f8fa' },
  expired: { label: '已过期', color: '#cf222e', bgColor: '#fff1f0' },
  rate_limited: { label: '限流', color: '#cf222e', bgColor: '#fff1f0' },
};

export default function MultiKeyProviderCard({
  providerId,
  providerName,
  keys,
  onAddKey,
  onToggleKey,
  onSetPrimary,
  onDeleteKey,
}: MultiKeyProviderCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const hasHealthyKey = keys.some(k => k.isActive && k.status === 'healthy');
  const primaryKey = keys.find(k => k.isPrimary);
  const sortedKeys = [...keys].sort((a, b) => a.priority - b.priority);

  const handleDelete = (id: string) => {
    if (confirmDelete === id) {
      onDeleteKey(id);
      setConfirmDelete(null);
    } else {
      setConfirmDelete(id);
    }
  };

  return (
    <div className="bg-white border border-[#d0d7de] rounded-lg overflow-hidden">
      <div
        onClick={() => setExpanded(!expanded)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#f6f8fa] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0969da]/10 flex items-center justify-center">
            <Key size={20} className="text-[#0969da]" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-semibold text-[#24292f]">{providerName}</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-[#57606a]">{providerId}</span>
              <span className="text-xs text-[#57606a]">
                {keys.length} 个密钥
              </span>
              {primaryKey && (
                <span className={cn(
                  'px-1.5 py-0.5 text-[10px] font-medium rounded-full',
                  hasHealthyKey ? 'bg-[#dafbe1] text-[#1a7f37]' : 'bg-[#fff8c5] text-[#7d4e00]'
                )}>
                  {hasHealthyKey ? '可用' : '退化'}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); onAddKey(providerId); }}
            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold text-[#0969da] border border-[#0969da]/30 rounded-md hover:bg-[#0969da]/5"
          >
            <Plus size={12} />
            添加密钥
          </button>
          {expanded ? <ChevronDown size={16} className="text-[#57606a]" /> : <ChevronRight size={16} className="text-[#57606a]" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-[#d0d7de]">
          {sortedKeys.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-[#8c959f]">
              暂无密钥，请点击上方按钮添加
            </div>
          ) : (
            <div>
              {sortedKeys.map((key, index) => {
                const statusConfig = STATUS_CONFIG[key.status] || STATUS_CONFIG.disabled;
                return (
                  <div
                    key={key.id}
                    className={cn(
                      'px-5 py-3 flex items-center justify-between',
                      index < sortedKeys.length - 1 && 'border-b border-[#d0d7de]/50'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex-shrink-0">
                        {key.isPrimary ? (
                          <Star size={16} className="text-[#bf8700] fill-[#bf8700]" />
                        ) : (
                          <span className="text-xs text-[#8c959f] font-mono w-4 text-center">
                            {key.priority}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[#24292f] truncate">
                            {key.keyName}
                          </span>
                          <span
                            className="px-1.5 py-0.5 text-[10px] font-medium rounded-full"
                            style={{
                              color: statusConfig.color,
                              backgroundColor: statusConfig.bgColor,
                            }}
                          >
                            {statusConfig.label}
                          </span>
                        </div>
                        <div className="text-xs text-[#57606a] font-mono mt-0.5">
                          {key.maskDisplay}
                        </div>
                        <div className="text-[10px] text-[#8c959f] mt-0.5">
                          成功: {key.totalSuccesses} / 失败: {key.totalFailures}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!key.isPrimary && key.isActive && (
                        <button
                          onClick={() => onSetPrimary(key.id)}
                          className="p-1.5 text-[#57606a] hover:text-[#bf8700] hover:bg-[#f6f8fa] rounded"
                          title="设为主密钥"
                        >
                          <Star size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => onToggleKey(key.id)}
                        className={cn(
                          'p-1.5 rounded',
                          key.isActive
                            ? 'text-[#2da44e] hover:bg-[#dafbe1]'
                            : 'text-[#57606a] hover:bg-[#f6f8fa]'
                        )}
                        title={key.isActive ? '禁用' : '启用'}
                      >
                        {key.isActive ? <Power size={14} /> : <PowerOff size={14} />}
                      </button>
                      {!key.isPrimary && (
                        confirmDelete === key.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(key.id)}
                              className="px-2 py-1 text-[10px] font-medium text-white bg-[#cf222e] rounded hover:bg-[#a40e26]"
                            >
                              确认
                            </button>
                            <button
                              onClick={() => setConfirmDelete(null)}
                              className="px-2 py-1 text-[10px] font-medium text-[#57606a] border border-[#d0d7de] rounded hover:bg-[#f6f8fa]"
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDelete(key.id)}
                            className="p-1.5 text-[#cf222e] hover:bg-[#fff1f0] rounded"
                            title="删除"
                          >
                            <Trash2 size={14} />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

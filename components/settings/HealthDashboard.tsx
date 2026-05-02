"use client";

import React from 'react';
import { RefreshCw, AlertTriangle, CheckCircle, XCircle, TrendingUp, Clock, Bell, BellOff } from 'lucide-react';
import { HealthStatus, Alert, ProviderHealth } from '@/types/api-key';
import { cn } from '@/lib/utils';

interface HealthDashboardProps {
  healthStatus: HealthStatus | null;
  alerts: Alert[];
  onRefresh: () => void;
  onAcknowledgeAlert: (alertId: string) => void;
}

const HEALTH_COLORS: Record<string, { bg: string; text: string; border: string; label: string }> = {
  excellent: { bg: '#dafbe1', text: '#1a7f37', border: '#4ac26b', label: '优秀' },
  good: { bg: '#ddf4ff', text: '#0969da', border: '#54aeff', label: '良好' },
  warning: { bg: '#fff8c5', text: '#7d4e00', border: '#d4a72c', label: '警告' },
  critical: { bg: '#fff1f0', text: '#cf222e', border: '#ff8182', label: '危险' },
};

const SEVERITY_ICONS: Record<string, React.ReactNode> = {
  critical: <XCircle size={16} className="text-[#cf222e]" />,
  warning: <AlertTriangle size={16} className="text-[#bf8700]" />,
  info: <Bell size={16} className="text-[#0969da]" />,
};

function ProviderCard({ provider }: { provider: ProviderHealth }) {
  const healthColor = HEALTH_COLORS[provider.status] || HEALTH_COLORS.warning;

  return (
    <div className="bg-white border border-[#d0d7de] rounded-lg p-5">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-[#24292f]">{provider.providerName}</h4>
        <span
          className="px-2 py-0.5 text-[10px] font-medium rounded-full"
          style={{ color: healthColor.text, backgroundColor: healthColor.bg }}
        >
          {healthColor.label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="text-center p-2 bg-[#f6f8fa] rounded">
          <div className="text-lg font-bold text-[#24292f]">
            {provider.stats.successRate}%
          </div>
          <div className="text-[10px] text-[#57606a]">成功率</div>
        </div>
        <div className="text-center p-2 bg-[#f6f8fa] rounded">
          <div className="text-lg font-bold text-[#24292f]">
            {provider.stats.totalCalls24h}
          </div>
          <div className="text-[10px] text-[#57606a]">24h 请求</div>
        </div>
        <div className="text-center p-2 bg-[#f6f8fa] rounded">
          <div className="text-lg font-bold text-[#24292f]">
            {provider.stats.avgResponseTimeMs}ms
          </div>
          <div className="text-[10px] text-[#57606a]">平均响应</div>
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-[#57606a]">
        <span>可用密钥: {provider.healthyKeys}/{provider.totalKeys}</span>
        {provider.cooledDownKeys > 0 && (
          <span className="text-[#bf8700]">冷却: {provider.cooledDownKeys}</span>
        )}
      </div>

      {provider.primaryKey && (
        <div className="mt-2 pt-2 border-t border-[#d0d7de]/50">
          <span className="text-[11px] text-[#8c959f]">
            主密钥: {provider.primaryKey.keyName} · 在线率: {provider.primaryKey.uptimePercentage}%
          </span>
        </div>
      )}

      {provider.alerts.length > 0 && (
        <div className="mt-2 space-y-1">
          {provider.alerts.map(alert => (
            <div key={alert.id} className="flex items-center gap-1.5 text-[11px] text-[#cf222e]">
              <AlertTriangle size={12} />
              {alert.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HealthDashboard({
  healthStatus,
  alerts,
  onRefresh,
  onAcknowledgeAlert,
}: HealthDashboardProps) {
  if (!healthStatus) {
    return (
      <div className="text-center py-12">
        <HeartLoader />
        <p className="text-sm text-[#8c959f] mt-4">加载健康数据中...</p>
      </div>
    );
  }

  const overallHealth = HEALTH_COLORS[healthStatus.overallHealth] || HEALTH_COLORS.warning;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: overallHealth.border }}
          />
          <span className="text-sm font-semibold text-[#24292f]">
            整体状态: {overallHealth.label}
          </span>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1 px-3 py-1.5 text-[12px] font-semibold text-[#57606a] border border-[#d0d7de] rounded hover:bg-[#f6f8fa]"
        >
          <RefreshCw size={13} />
          刷新
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {healthStatus.providers.map(provider => (
          <ProviderCard key={provider.providerId} provider={provider} />
        ))}
      </div>

      {alerts.filter(a => !a.isAcknowledged).length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-[#24292f] mb-3 flex items-center gap-2">
            <BellOff size={15} className="text-[#bf8700]" />
            活跃告警
          </h4>
          <div className="space-y-2">
            {alerts.filter(a => !a.isAcknowledged).map(alert => (
              <div
                key={alert.id}
                className="flex items-center justify-between p-3 bg-[#fff8c5] border border-[#d4a72c]/30 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  {SEVERITY_ICONS[alert.severity]}
                  <div>
                    <p className="text-[13px] font-medium text-[#7d4e00]">{alert.message}</p>
                    <p className="text-[11px] text-[#8c959f]">
                      {new Date(alert.triggeredAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onAcknowledgeAlert(alert.id)}
                  className="px-3 py-1 text-[11px] font-semibold text-[#57606a] border border-[#d0d7de] rounded hover:bg-white"
                >
                  确认
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function HeartLoader() {
  return (
    <div className="inline-flex items-center justify-center">
      <Heart className="animate-pulse text-[#cf222e]" size={32} />
    </div>
  );
}

const Heart = ({ className, size }: { className?: string; size: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

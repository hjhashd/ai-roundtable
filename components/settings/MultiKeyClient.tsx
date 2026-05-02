"use client";

import React, { useState, useEffect } from 'react';
import { Key, Heart, FileSearch, ArrowRightCircle, Loader2 } from 'lucide-react';
import { useMultiKeyManager } from '@/hooks/useMultiKeyManager';
import { checkMigrationStatus, migrateFromProviderConfigs } from '@/lib/db';
import MultiKeyProviderCard from './MultiKeyProviderCard';
import AddKeyModal from './AddKeyModal';
import HealthDashboard from './HealthDashboard';
import FailureLogViewer from './FailureLogViewer';
import { cn } from '@/lib/utils';

const PROVIDER_NAMES: Record<string, string> = {
  gemini: 'Google Gemini',
  deepseek: 'DeepSeek',
  kimi: 'Kimi (Moonshot)',
  siliconflow: 'SiliconFlow',
};

type TabKey = 'keys' | 'dashboard' | 'logs';

export default function MultiKeyClient() {
  const [activeTab, setActiveTab] = useState<TabKey>('keys');
  const [addKeyProvider, setAddKeyProvider] = useState<string | null>(null);
  const [needsMigration, setNeedsMigration] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationDone, setMigrationDone] = useState(false);

  const {
    keys,
    keysByProvider,
    healthStatus,
    failureLogs,
    alerts,
    loading,
    mounted,
    loadKeys,
    createKey,
    toggleKey,
    setPrimaryKey,
    deleteKey,
    loadHealthStatus,
    loadFailureLogs,
    loadAlerts,
    acknowledgeAlert,
  } = useMultiKeyManager();

  useEffect(() => {
    if (mounted && keys.length === 0) {
      checkMigrationStatus().then((status) => {
        if (status.needsMigration) {
          setNeedsMigration(true);
        }
      }).catch(() => {});
    }
  }, [mounted, keys.length]);

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      await migrateFromProviderConfigs();
      setMigrationDone(true);
      setNeedsMigration(false);
      await loadKeys();
    } catch (err) {
      console.error('迁移失败:', err);
    } finally {
      setMigrating(false);
    }
  };

  if (!mounted || loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse"
          />
        ))}
      </div>
    );
  }

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'keys', label: '密钥管理', icon: <Key size={15} /> },
    { key: 'dashboard', label: '健康仪表盘', icon: <Heart size={15} /> },
    { key: 'logs', label: '失败日志', icon: <FileSearch size={15} /> },
  ];

  const allProviderIds = ['gemini', 'deepseek', 'kimi', 'siliconflow'];

  return (
    <div>
      <div className="flex border-b border-[#d0d7de] mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors',
              activeTab === tab.key
                ? 'text-[#0969da] border-[#0969da]'
                : 'text-[#57606a] border-transparent hover:text-[#24292f] hover:border-[#d0d7de]'
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'keys' && needsMigration && !migrationDone && (
        <div className="mb-6 p-5 bg-[#0969da]/5 border border-[#0969da]/20 rounded-lg">
          <div className="flex items-start gap-3">
            <ArrowRightCircle size={20} className="text-[#0969da] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#24292f]">检测到旧版 API 密钥</p>
              <p className="text-xs text-[#57606a] mt-1">
                系统检测到 provider_configs 表中存在旧密钥，但尚未迁移到新的多密钥管理系统。
                点击下方按钮一键迁移（自动加密存储）。
              </p>
              <button
                onClick={handleMigrate}
                disabled={migrating}
                className="mt-3 flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0969da] rounded-md hover:bg-[#0550ae] disabled:opacity-50"
              >
                {migrating ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    迁移中...
                  </>
                ) : (
                  <>
                    <ArrowRightCircle size={14} />
                    一键迁移密钥
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'keys' && (
        <div className="space-y-4">
          {allProviderIds.map((providerId) => {
            const providerKeys = keysByProvider[providerId] || [];

            return (
              <MultiKeyProviderCard
                key={providerId}
                providerId={providerId}
                providerName={PROVIDER_NAMES[providerId] || providerId}
                keys={providerKeys}
                onAddKey={() => setAddKeyProvider(providerId)}
                onToggleKey={toggleKey}
                onSetPrimary={setPrimaryKey}
                onDeleteKey={deleteKey}
              />
            );
          })}

          {addKeyProvider && (
            <AddKeyModal
              providerId={addKeyProvider}
              providerName={PROVIDER_NAMES[addKeyProvider] || addKeyProvider}
              onClose={() => setAddKeyProvider(null)}
              onSubmit={async (data) => {
                await createKey(data);
                setAddKeyProvider(null);
              }}
            />
          )}
        </div>
      )}

      {activeTab === 'dashboard' && (
        <HealthDashboard
          healthStatus={healthStatus}
          alerts={alerts}
          onRefresh={loadHealthStatus}
          onAcknowledgeAlert={acknowledgeAlert}
        />
      )}

      {activeTab === 'logs' && (
        <FailureLogViewer
          failureLogs={failureLogs}
          onLoadLogs={loadFailureLogs}
        />
      )}
    </div>
  );
}

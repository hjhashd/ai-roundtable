"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Globe, Server, Shield, Zap, Wifi, WifiOff } from "lucide-react";

interface ProxyConfigPanelProps {
  globalProxy: any;
  providerProxies: any[];
  testing: boolean;
  testResult: { connected: boolean; latency?: number; error?: string } | null;
  onSaveGlobal: (config: any) => void;
  onToggleGlobal: (enabled: boolean) => void;
  onToggleProvider: (providerId: string, enabled: boolean) => void;
  onTestConnection: () => void;
}

const PROVIDER_LABELS: Record<string, string> = {
  gemini: 'Google Gemini',
  deepseek: 'DeepSeek',
  kimi: 'Kimi (Moonshot)',
  siliconflow: 'SiliconFlow',
};

export default function ProxyConfigPanel({
  globalProxy,
  providerProxies,
  testing,
  testResult,
  onSaveGlobal,
  onToggleGlobal,
  onToggleProvider,
  onTestConnection,
}: ProxyConfigPanelProps) {
  const [host, setHost] = React.useState(globalProxy?.host || '127.0.0.1');
  const [port, setPort] = React.useState(String(globalProxy?.port || 10808));
  const [protocol, setProtocol] = React.useState(globalProxy?.protocol || 'http');
  const [username, setUsername] = React.useState(globalProxy?.username || '');
  const [password, setPassword] = React.useState(globalProxy?.password || '');
  const [showPassword, setShowPassword] = React.useState(false);

  React.useEffect(() => {
    if (globalProxy) {
      setHost(globalProxy.host || '127.0.0.1');
      setPort(String(globalProxy.port || 10808));
      setProtocol(globalProxy.protocol || 'http');
      setUsername(globalProxy.username || '');
      setPassword(globalProxy.password || '');
    }
  }, [globalProxy?.id]);

  const handleSave = () => {
    onSaveGlobal({
      protocol,
      host,
      port: parseInt(port, 10) || 10808,
      username: username || undefined,
      password: password || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-[#d0d7de] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-[#0969da]" />
            <h2 className="text-lg font-semibold text-[#24292f]">全局代理配置</h2>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={globalProxy?.enabled || false}
              onChange={(e) => onToggleGlobal(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-[#d0d7de] peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#0969da]/30 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-[#d0d7de] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2da44e]"></div>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">协议</label>
            <select
              value={protocol}
              onChange={(e) => setProtocol(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            >
              <option value="http">HTTP</option>
              <option value="https">HTTPS</option>
              <option value="socks5">SOCKS5</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">主机地址</label>
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="127.0.0.1"
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">端口</label>
            <input
              type="number"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              placeholder="10808"
              min={1}
              max={65535}
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">用户名 (可选)</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57606a] mb-1">密码 (可选)</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 pr-10 text-sm border border-[#d0d7de] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0969da]/30 focus:border-[#0969da]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#57606a] hover:text-[#24292f]"
              >
                {showPassword ? <WifiOff size={16} /> : <Wifi size={16} />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-[#2da44e] text-white text-sm font-medium rounded-md hover:bg-[#2c974b] transition-colors"
          >
            保存配置
          </button>
          <button
            onClick={onTestConnection}
            disabled={testing}
            className="px-4 py-2 border border-[#d0d7de] text-[#24292f] text-sm font-medium rounded-md hover:bg-[#f6f8fa] transition-colors disabled:opacity-50"
          >
            {testing ? '测试中...' : '测试连接'}
          </button>
          {testResult && (
            <span className={cn(
              "text-sm font-medium",
              testResult.connected ? "text-[#2da44e]" : "text-[#cf222e]"
            )}>
              {testResult.connected
                ? `已连接，延迟 ${testResult.latency}ms`
                : `连接失败: ${testResult.error || '未知错误'}`}
            </span>
          )}
        </div>
      </div>

      {providerProxies.length > 0 && (
        <div className="bg-white rounded-lg border border-[#d0d7de] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Server size={18} className="text-[#8250df]" />
            <h2 className="text-lg font-semibold text-[#24292f]">供应商代理设置</h2>
          </div>
          <div className="space-y-3">
            {providerProxies.map((proxy) => {
              const label = PROVIDER_LABELS[proxy.targetId] || proxy.targetId;
              return (
                <div
                  key={proxy.id}
                  className="flex items-center justify-between py-3 px-4 bg-[#f6f8fa] rounded-lg border border-[#d0d7de]"
                >
                  <div className="flex items-center gap-3">
                    <Shield size={16} className="text-[#57606a]" />
                    <span className="text-sm font-medium text-[#24292f]">{label}</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={proxy.enabled || false}
                      onChange={(e) => onToggleProvider(proxy.targetId, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#d0d7de] peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#0969da]/30 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-[#d0d7de] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#2da44e]"></div>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

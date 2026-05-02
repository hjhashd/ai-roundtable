"use client";

import React, { useState } from "react";
import { useProxyConfig } from "@/hooks/useProxyConfig";
import ProxyConfigPanel from "./ProxyConfigPanel";

export default function ProxyClient() {
  const {
    globalProxy,
    providerProxies,
    loading,
    saveGlobalProxy,
    saveProviderProxy,
    toggleGlobalProxy,
    toggleProviderProxy,
    testConnection,
  } = useProxyConfig();

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ connected: boolean; latency?: number; error?: string } | null>(null);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse" />
        ))}
      </div>
    );
  }

  const handleTestConnection = async () => {
    if (!globalProxy) return;
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testConnection({
        protocol: globalProxy.protocol,
        host: globalProxy.host,
        port: globalProxy.port,
        username: globalProxy.username,
        password: globalProxy.password,
      });
      setTestResult(result);
    } catch (e: any) {
      setTestResult({ connected: false, error: e.message || 'Test failed' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <ProxyConfigPanel
      globalProxy={globalProxy}
      providerProxies={providerProxies}
      testing={testing}
      testResult={testResult}
      onSaveGlobal={saveGlobalProxy}
      onToggleGlobal={toggleGlobalProxy}
      onToggleProvider={toggleProviderProxy}
      onTestConnection={handleTestConnection}
    />
  );
}

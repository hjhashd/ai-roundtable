"use client";

import React, { useState } from "react";
import { useProviderManager } from "@/hooks/useProviderManager";
import { Plus, Server } from "lucide-react";
import ProviderCard from "./ProviderCard";
import AddProviderModal from "./AddProviderModal";

export default function ProvidersClient() {
  const { customProviders, loading, addProvider, updateProvider, deleteProvider } = useProviderManager();
  const [showAddModal, setShowAddModal] = useState(false);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-24 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#57606a]">
          {customProviders.length === 0
            ? '暂无自定义供应商，点击添加按钮创建新的 AI 服务商。'
            : `共 ${customProviders.length} 个自定义供应商`}
        </p>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#2da44e] text-white text-sm font-medium rounded-md hover:bg-[#2c974b] transition-colors"
        >
          <Plus size={16} />
          添加供应商
        </button>
      </div>

      {customProviders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border border-[#d0d7de]">
          <Server size={48} className="mx-auto text-[#d0d7de] mb-4" />
          <p className="text-[#57606a] text-sm">点击上方按钮添加您的第一个自定义 AI 供应商</p>
        </div>
      ) : (
        <div className="space-y-4">
          {customProviders.map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              onUpdate={(data) => updateProvider(provider.id, data)}
              onDelete={() => deleteProvider(provider.id)}
            />
          ))}
        </div>
      )}

      {showAddModal && (
        <AddProviderModal
          onClose={() => setShowAddModal(false)}
          onSubmit={async (data) => {
            await addProvider(data);
            setShowAddModal(false);
          }}
        />
      )}
    </div>
  );
}

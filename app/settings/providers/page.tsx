"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Server, Settings } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const ProvidersClient = dynamic(
  () => import("@/components/settings/ProvidersClient"),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-8">
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-24 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    ),
  }
);

export default function ProvidersPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#8250df]/10 flex items-center justify-center">
              <Server size={20} className="text-[#8250df]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#24292f]">供应商管理</h1>
              <p className="text-sm text-[#57606a]">管理自定义 AI 服务商</p>
            </div>
          </div>
        </div>
        <ProvidersClient />
      </div>
    </div>
  );
}

"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Key, AlertCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const MultiKeyClient = dynamic(
  () => import("@/components/settings/MultiKeyClient"),
  {
    ssr: false,
    loading: () => <ApiKeysSkeleton />,
  }
);

function ApiKeysSkeleton() {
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

export default function ApiKeysPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#0969da]/10 flex items-center justify-center">
              <Key size={20} className="text-[#0969da]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#24292f]">多密钥管理</h1>
              <p className="text-sm text-[#57606a]">管理各供应商的多个 API 密钥，支持自动故障切换和健康监控</p>
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-start gap-3 p-4 bg-[#fff8c5] border border-[#d4a72c]/30 rounded-lg">
          <AlertCircle size={18} className="text-[#7d4e00] flex-shrink-0 mt-0.5" />
          <div className="text-sm text-[#7d4e00]">
            <p className="font-semibold mb-1">{t.securityNotice}</p>
            <p>{t.securityNoticeText}</p>
          </div>
        </div>

        <MultiKeyClient />
      </div>
    </div>
  );
}

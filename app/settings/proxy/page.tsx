"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Globe, Server, AlertCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const ProxyClient = dynamic(
  () => import("@/components/settings/ProxyClient"),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-8">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    ),
  }
);

export default function ProxyPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#0969da]/10 flex items-center justify-center">
              <Globe size={20} className="text-[#0969da]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#24292f]">代理配置</h1>
              <p className="text-sm text-[#57606a]">配置网络代理以访问 AI 服务商 API</p>
            </div>
          </div>
        </div>
        <ProxyClient />
      </div>
    </div>
  );
}

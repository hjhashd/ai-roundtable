"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Bot, Sparkles } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const ModelsClient = dynamic(
  () => import("@/components/settings/ModelsClient"),
  {
    ssr: false,
    loading: () => <ModelsSkeleton />,
  }
);

function ModelsSkeleton() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <div className="h-8 w-48 bg-[#f6f8fa] rounded animate-pulse mb-2" />
          <div className="h-4 w-96 bg-[#f6f8fa] rounded animate-pulse" />
        </div>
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
  );
}

export default function ModelsPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#2da44e]/10 flex items-center justify-center">
              <Bot size={20} className="text-[#2da44e]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#24292f]">{t.manageModels}</h1>
              <p className="text-sm text-[#57606a]">{t.modelsSubtitle}</p>
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-start gap-3 p-4 bg-[#ddf4ff] border border-[#54aeff]/30 rounded-lg">
          <Sparkles size={18} className="text-[#0969da] flex-shrink-0 mt-0.5" />
          <div className="text-sm text-[#0969da]">
            <p className="font-semibold mb-1">{t.modelSelection}</p>
            <p>{t.modelSelectionText}</p>
          </div>
        </div>

        <ModelsClient />
      </div>
    </div>
  );
}

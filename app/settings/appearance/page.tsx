"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Palette, Monitor } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const AppearanceClient = dynamic(
  () => import("@/components/settings/AppearanceClient"),
  {
    ssr: false,
    loading: () => <AppearanceSkeleton />,
  }
);

function AppearanceSkeleton() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <div className="h-8 w-48 bg-[#f6f8fa] rounded animate-pulse mb-2" />
          <div className="h-4 w-96 bg-[#f6f8fa] rounded animate-pulse" />
        </div>
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-48 bg-[#f6f8fa] rounded-lg border border-[#d0d7de] animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AppearancePage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#7c3aed]/10 flex items-center justify-center">
              <Palette size={20} className="text-[#7c3aed]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#24292f]">{t.customizeAppearance}</h1>
              <p className="text-sm text-[#57606a]">{t.appearanceSubtitle}</p>
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-start gap-3 p-4 bg-[#f6f8fa] border border-[#d0d7de] rounded-lg">
          <Monitor size={18} className="text-[#57606a] flex-shrink-0 mt-0.5" />
          <div className="text-sm text-[#57606a]">
            <p className="font-semibold mb-1 text-[#24292f]">{t.interfacePreferences}</p>
            <p>{t.interfacePreferencesText}</p>
          </div>
        </div>

        <AppearanceClient />
      </div>
    </div>
  );
}

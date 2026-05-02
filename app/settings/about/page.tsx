"use client";

import React from "react";
import { Info, Github, Heart, ExternalLink } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export default function AboutPage() {
  const { t } = useLanguage();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-[#57606a]/10 flex items-center justify-center">
              <Info size={20} className="text-[#57606a]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#24292f]">{t.appInfo}</h1>
              <p className="text-sm text-[#57606a]">{t.aboutSubtitle}</p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-[#d0d7de] rounded-lg p-6">
            <h2 className="text-lg font-semibold text-[#24292f] mb-4">
              AI Roundtable
            </h2>
            <p className="text-sm text-[#57606a] mb-4 leading-relaxed">
              A professional hub for multiple AI experts discussion. Bring
              together diverse AI models to debate, collaborate, and refine
              answers to complex problems.
            </p>
            <div className="flex items-center gap-2 text-sm text-[#57606a]">
              <span className="font-medium">{t.version}:</span>
              <span className="font-mono bg-[#f6f8fa] px-2 py-0.5 rounded border border-[#d0d7de]">
                1.0.0
              </span>
            </div>
          </div>

          <div className="bg-white border border-[#d0d7de] rounded-lg p-6">
            <h2 className="text-lg font-semibold text-[#24292f] mb-4">
              {t.supportedProviders}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { name: "Google Gemini", color: "#059669" },
                { name: "DeepSeek", color: "#2563eb" },
                { name: "Kimi (Moonshot)", color: "#7c3aed" },
                { name: "SiliconFlow", color: "#db2777" },
              ].map((provider) => (
                <div
                  key={provider.name}
                  className="flex items-center gap-2 px-3 py-2 bg-[#f6f8fa] rounded-md border border-[#d0d7de]"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: provider.color }}
                  />
                  <span className="text-sm font-medium text-[#24292f]">
                    {provider.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#d0d7de] rounded-lg p-6">
            <h2 className="text-lg font-semibold text-[#24292f] mb-4">
              {t.openSource}
            </h2>
            <p className="text-sm text-[#57606a] mb-4">
              {t.openSourceText}
            </p>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#f6f8fa] border border-[#d0d7de] rounded-md text-sm font-semibold text-[#24292f] hover:bg-[#ebf0f4] transition-all"
            >
              <Github size={16} />
              {t.viewOnGitHub}
              <ExternalLink size={12} className="text-[#8c959f]" />
            </a>
          </div>

          <div className="flex items-center justify-center gap-1 text-xs text-[#8c959f] pt-4">
            <span>Made with</span>
            <Heart size={12} className="text-[#cf222e] fill-current" />
            <span>{t.madeWithLove}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

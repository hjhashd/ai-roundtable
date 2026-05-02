"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { Globe, Type, Layout } from "lucide-react";

export default function AppearanceClient() {
  const { language, setLanguage, t } = useLanguage();
  const [fontSize, setFontSize] = useState<"small" | "medium" | "large">(
    "medium"
  );
  const [compactMode, setCompactMode] = useState(false);

  useEffect(() => {
    const storedFontSize = localStorage.getItem("ar_font_size") as
      | "small"
      | "medium"
      | "large"
      | null;
    const storedCompact = localStorage.getItem("ar_compact_mode");
    if (storedFontSize) setFontSize(storedFontSize);
    if (storedCompact) setCompactMode(storedCompact === "true");
  }, []);

  const handleFontSizeChange = (size: "small" | "medium" | "large") => {
    setFontSize(size);
    localStorage.setItem("ar_font_size", size);
    document.documentElement.setAttribute("data-font-size", size);
  };

  const handleCompactModeChange = (enabled: boolean) => {
    setCompactMode(enabled);
    localStorage.setItem("ar_compact_mode", String(enabled));
    document.documentElement.setAttribute(
      "data-compact",
      enabled ? "true" : "false"
    );
  };

  return (
    <div className="space-y-6 p-8">
      <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[var(--bg-primary)] border-b border-[var(--border-default)] flex items-center gap-2">
          <Globe size={16} className="text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {t.language}
          </span>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-secondary)] mb-3">
            {t.selectLanguage}
          </p>
          <div className="flex gap-2">
            {[
              { value: "en" as const, label: t.english },
              { value: "zh" as const, label: t.chinese },
            ].map((lang) => (
              <button
                key={lang.value}
                onClick={() => setLanguage(lang.value)}
                className={cn(
                  "px-4 py-2 rounded-md text-sm font-medium border transition-all",
                  language === lang.value
                    ? "bg-[var(--blue-default)] text-white border-[var(--blue-default)]"
                    : "bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-default)] hover:bg-[var(--bg-hover)]"
                )}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[var(--bg-primary)] border-b border-[var(--border-default)] flex items-center gap-2">
          <Type size={16} className="text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {t.fontSize}
          </span>
        </div>
        <div className="p-4">
          <p className="text-sm text-[var(--text-secondary)] mb-3">
            {t.fontSizeDescription}
          </p>
          <div className="flex gap-2">
            {[
              { value: "small" as const, label: t.small, sample: "Aa" },
              { value: "medium" as const, label: t.medium, sample: "Aa" },
              { value: "large" as const, label: t.large, sample: "Aa" },
            ].map((size) => (
              <button
                key={size.value}
                onClick={() => handleFontSizeChange(size.value)}
                className={cn(
                  "flex-1 px-4 py-3 rounded-md text-sm font-medium border transition-all flex flex-col items-center gap-1",
                  fontSize === size.value
                    ? "bg-[var(--blue-default)]/5 border-[var(--blue-default)] text-[var(--blue-default)]"
                    : "bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-default)] hover:bg-[var(--bg-hover)]"
                )}
              >
                <span
                  className={cn(
                    "font-semibold",
                    size.value === "small" && "text-sm",
                    size.value === "medium" && "text-base",
                    size.value === "large" && "text-lg"
                  )}
                >
                  {size.sample}
                </span>
                <span className="text-[11px]">{size.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[var(--bg-primary)] border-b border-[var(--border-default)] flex items-center gap-2">
          <Layout size={16} className="text-[var(--text-secondary)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">{t.layout}</span>
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                {t.compactMode}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {t.compactModeDescription}
              </div>
            </div>
            <button
              onClick={() => handleCompactModeChange(!compactMode)}
              className={cn(
                "relative w-11 h-6 rounded-full transition-colors",
                compactMode ? "bg-[var(--green-default)]" : "bg-[var(--border-default)]"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform",
                  compactMode && "translate-x-5"
                )}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

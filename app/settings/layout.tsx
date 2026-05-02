"use client";

import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Key,
  Bot,
  Palette,
  Info,
  ChevronRight,
  ArrowLeft,
  Settings,
  Globe,
  Server,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLanguage } from "@/contexts/LanguageContext";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const pathname = usePathname();

  const navItems = [
    {
      id: "api-keys",
      label: t.apiKeys,
      href: "/settings/api-keys",
      icon: <Key size={18} />,
      description: t.apiKeysDescription,
    },
    {
      id: "models",
      label: t.models,
      href: "/settings/models",
      icon: <Bot size={18} />,
      description: t.modelsDescription,
    },
    {
      id: "proxy",
      label: "代理配置",
      href: "/settings/proxy",
      icon: <Globe size={18} />,
      description: "配置网络代理访问 AI API",
    },
    {
      id: "providers",
      label: "供应商管理",
      href: "/settings/providers",
      icon: <Server size={18} />,
      description: "管理自定义 AI 服务商",
    },
    {
      id: "appearance",
      label: t.appearance,
      href: "/settings/appearance",
      icon: <Palette size={18} />,
      description: t.appearanceDescription,
    },
    {
      id: "about",
      label: t.about,
      href: "/settings/about",
      icon: <Info size={18} />,
      description: t.aboutDescription,
    },
  ];

  return (
    <div className="flex h-screen bg-[var(--bg-primary)] overflow-hidden">
      <nav className="w-72 border-r border-[var(--border-default)] bg-[var(--bg-primary)] flex flex-col h-full overflow-hidden">
        <div className="p-6 flex items-center justify-start">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--blue-default)] hover:border-[var(--blue-default)] hover:shadow-md transition-all group"
          >
            <ArrowLeft
              size={18}
              className="group-hover:-translate-x-1 transition-transform"
            />
            {t.backToChat}
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.id}
                href={item.href}
                prefetch={true}
                className={cn(
                  "group flex items-center gap-3 px-3 py-3 rounded-md transition-all border",
                  isActive
                    ? "bg-[var(--bg-card)] border-[var(--border-default)] shadow-sm text-[var(--blue-default)]"
                    : "border-transparent text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                )}
              >
                <span
                  className={cn(
                    "flex-shrink-0",
                    isActive ? "text-[var(--blue-default)]" : "text-[var(--text-secondary)]"
                  )}
                >
                  {item.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold">{item.label}</div>
                  <div
                    className={cn(
                      "text-[11px] truncate",
                      isActive ? "text-[var(--blue-default)]/70" : "text-[var(--text-muted)]"
                    )}
                  >
                    {item.description}
                  </div>
                </div>
                <ChevronRight
                  size={14}
                  className={cn(
                    "flex-shrink-0 transition-opacity",
                    isActive
                      ? "text-[var(--blue-default)] opacity-100"
                      : "text-[var(--text-muted)] opacity-0 group-hover:opacity-100"
                  )}
                />
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[var(--bg-secondary)]">
        <Suspense
          fallback={
            <div className="flex-1 p-8">
              <div className="max-w-2xl mx-auto space-y-6">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-96" />
                <div className="space-y-4 mt-8">
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
              </div>
            </div>
          }
        >
          {children}
        </Suspense>
      </div>
    </div>
  );
}

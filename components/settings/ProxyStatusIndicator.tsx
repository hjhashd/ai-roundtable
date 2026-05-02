"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ProxyStatusIndicatorProps {
  connected: boolean | null;
  label?: string;
}

export default function ProxyStatusIndicator({ connected, label }: ProxyStatusIndicatorProps) {
  const getColor = () => {
    if (connected === null) return 'bg-[#d0d7de]';
    return connected ? 'bg-[#2da44e]' : 'bg-[#cf222e]';
  };

  const getTextColor = () => {
    if (connected === null) return 'text-[#57606a]';
    return connected ? 'text-[#2da44e]' : 'text-[#cf222e]';
  };

  const getStatusText = () => {
    if (connected === null) return '未检测';
    return connected ? '已连接' : '连接失败';
  };

  return (
    <div className="flex items-center gap-2">
      <div className={cn("w-2.5 h-2.5 rounded-full", getColor())} />
      <span className={cn("text-xs font-medium", getTextColor())}>
        {label ? `${label}: ` : ''}{getStatusText()}
      </span>
    </div>
  );
}

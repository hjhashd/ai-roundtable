"use client";

import React from "react";
import { Message } from "@/types/chat";
import { SUPPORTED_MODELS } from "@/constants";
import { ProviderType } from "@/types/chat";
import { motion } from "motion/react";
import { AlertCircle, RefreshCw, Bot } from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { ThinkingBlock } from "./ThinkingBlock";
import { CopyButton } from "@/components/ui/CopyButton";

interface AIMessageProps {
  message: Message;
  onRetry?: () => void;
  onRetryWithModel?: () => void;
}

const getDynamicModelInfo = (modelId: string, provider?: string) => {
  const providerType = (provider || 'gemini') as ProviderType;

  const providerColors: Record<ProviderType, { color: string; bgColor: string; borderColor: string }> = {
    gemini: { color: '#15803d', bgColor: '#f0fdf4', borderColor: '#bbf7d0' },
    deepseek: { color: '#0369a1', bgColor: '#f0f9ff', borderColor: '#bae6fd' },
    kimi: { color: '#7c3aed', bgColor: '#f5f3ff', borderColor: '#ddd6fe' },
    siliconflow: { color: '#c2410c', bgColor: '#fff7ed', borderColor: '#fed7aa' },
  };

  const name = modelId.split('/').pop() || modelId;

  return {
    id: modelId,
    name,
    provider: providerType,
    color: providerColors[providerType]?.color || '#57606a',
    bgColor: providerColors[providerType]?.bgColor || '#f3f4f6',
    borderColor: providerColors[providerType]?.borderColor || '#e5e7eb',
    description: `${providerType} model`,
  };
};

export const AIMessage: React.FC<AIMessageProps> = ({ message, onRetry, onRetryWithModel }) => {
  const model =
    SUPPORTED_MODELS.find((m) => m.id === message.modelId) ||
    getDynamicModelInfo(message.modelId || '', message.provider);

  const isStreaming = message.isStreaming;
  const hasError = !!message.error;
  const isEmpty = !message.content && isStreaming;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-full mb-8 justify-start"
    >
      <div className="w-full flex flex-col items-start">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2 px-1">
          <span
            className={`w-2 h-2 rounded-full ${isStreaming ? "animate-pulse" : ""}`}
            style={{ backgroundColor: model.color }}
          />
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: model.color }}
          >
            {model.name}
          </span>
          <span className="text-[10px] text-[var(--text-muted)] font-mono">
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {isStreaming && (
            <span
              className="text-[10px] font-medium animate-pulse"
              style={{ color: model.color }}
            >
              typing…
            </span>
          )}
          {!isStreaming && !isEmpty && message.content && (
            <CopyButton text={message.content} />
          )}
        </div>

        {/* Content - Frameless Design */}
        <div className="w-full px-1">
          {isEmpty && isStreaming ? (
            <div className="flex items-center gap-1 text-[var(--text-muted)]">
              <span
                className="w-2 h-2 rounded-full animate-bounce"
                style={{ animationDelay: "0ms", backgroundColor: model.color }}
              />
              <span
                className="w-2 h-2 rounded-full animate-bounce"
                style={{
                  animationDelay: "150ms",
                  backgroundColor: model.color,
                }}
              />
              <span
                className="w-2 h-2 rounded-full animate-bounce"
                style={{
                  animationDelay: "300ms",
                  backgroundColor: model.color,
                }}
              />
            </div>
          ) : hasError ? (
            <div className="text-[14px] leading-relaxed text-[var(--danger-bg)]">
              {message.content}
            </div>
          ) : (
            <>
              {/* Thinking Process Block - Show during streaming or when content exists */}
              {(isStreaming || message.thinkingContent) && (
                <ThinkingBlock
                  content={message.thinkingContent || ''}
                  modelColor={model.color}
                  modelName={model.name}
                  isStreaming={isStreaming}
                />
              )}

              {/* Main Content */}
              <MarkdownRenderer content={message.content} />
              {isStreaming && (
                <span
                  className="streaming-cursor"
                  style={{ backgroundColor: model.color }}
                />
              )}
            </>
          )}
        </div>

        {/* Bottom actions: retry buttons */}
        {!isStreaming && !isEmpty && !hasError && message.content && onRetry && (
          <div className="mt-2 px-1 flex items-center gap-2">
            <button
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium
                border border-[var(--border-default)] text-[var(--text-muted)]
                hover:text-[var(--blue-default)] hover:border-[var(--blue-default)] hover:bg-[var(--bg-hover)]
                transition-all duration-150"
            >
              <RefreshCw size={12} />
              Retry
            </button>
            {onRetryWithModel && (
              <button
                onClick={onRetryWithModel}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium
                  border border-[var(--border-default)] text-[var(--text-muted)]
                  hover:text-[var(--emerald-text)] hover:border-[var(--emerald-border)] hover:bg-[var(--emerald-bg)]
                  transition-all duration-150"
              >
                <Bot size={12} />
                Retry as…
              </button>
            )}
          </div>
        )}

        {/* Error details */}
        {hasError && (
          <div className="mt-2 flex items-center gap-2 px-1">
            <AlertCircle size={14} className="text-[var(--danger-bg)]" />
            <span className="text-[11px] text-[var(--danger-bg)] font-medium">
              {message.error}
            </span>
            {onRetry && (
              <button
                onClick={onRetry}
                className="flex items-center gap-1 text-[11px] text-[var(--blue-default)] hover:underline font-medium"
              >
                <RefreshCw size={12} />
                Retry
              </button>
            )}
          </div>
        )}

        {/* Token usage */}
        {message.usage && !isStreaming && (
          <div className="mt-2 px-1 flex items-center gap-1.5">
            <span
              className="text-[10px] uppercase tracking-widest font-medium"
              style={{ color: model.color }}
            >
              Tokens: {message.usage.totalTokens}
            </span>
          </div>
        )}

        {/* Round indicator */}
        {message.round > 0 && (
          <div className="mt-1 px-1">
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest font-medium">
              Round {message.round}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

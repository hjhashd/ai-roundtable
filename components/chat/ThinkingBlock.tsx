"use client";

import React, { useState } from "react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { ChevronDown, ChevronRight, Brain, Copy, Check, Loader2 } from "lucide-react";

interface ThinkingBlockProps {
  content: string;
  modelColor: string;
  modelName: string;
  isStreaming?: boolean;
}

export const ThinkingBlock: React.FC<ThinkingBlockProps> = ({
  content,
  modelColor,
  modelName,
  isStreaming = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Silently fail
    }
  };

  const hasContent = content && content.trim().length > 0;

  return (
    <div className="thinking-block-wrapper">
      <div
        className="thinking-block-header"
        onClick={() => setIsExpanded(!isExpanded)}
        style={{ borderColor: modelColor }}
      >
        {/* Left side: Icon + Title */}
        <div className="flex items-center gap-2">
          {isExpanded ? (
            <ChevronDown size={14} style={{ color: modelColor }} />
          ) : (
            <ChevronRight size={14} style={{ color: modelColor }} />
          )}
          <Brain size={14} style={{ color: modelColor }} />
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: modelColor }}
          >
            {isStreaming && !hasContent ? "Thinking..." : "Thought Process"}
          </span>
          {!isStreaming && hasContent && (
            <span className="text-[10px] text-[var(--text-muted)] font-mono">
              ({modelName})
            </span>
          )}
        </div>

        {/* Right side: Copy button (only show when content exists) */}
        {hasContent && !isStreaming && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCopy();
            }}
            className={`thinking-copy-btn ${copied ? "copied" : ""}`}
            title={copied ? "Copied!" : "Copy thinking process"}
          >
            {copied ? (
              <>
                <Check size={12} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="thinking-block-content">
          {!hasContent && isStreaming ? (
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
              <Loader2 size={14} className="animate-spin" style={{ color: modelColor }} />
              <span className="text-xs">Waiting for thought process...</span>
            </div>
          ) : hasContent ? (
            <>
              <MarkdownRenderer content={content} />
              {isStreaming && (
                <span
                  className="streaming-cursor"
                  style={{ backgroundColor: modelColor }}
                />
              )}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
};

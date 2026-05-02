"use client";
import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '@/contexts/ChatContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '../../lib/utils';
import { MessageSquare, Plus, Trash2, History, Pencil, Check, X } from 'lucide-react';
import { smartTruncate, validateTitle } from '@/lib/utils/text-truncation';

interface ConversationItemProps {
  conv: {
    id: string;
    title: string;
    createdAt: number;
  };
  isActive: boolean;
  onLoad: (id: string) => void;
  onDelete: (e: React.MouseEvent, id: string) => void;
  onUpdateTitle: (id: string, newTitle: string) => void;
}

const ConversationItem: React.FC<ConversationItemProps> = ({
  conv,
  isActive,
  onLoad,
  onDelete,
  onUpdateTitle
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(conv.title);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditValue(conv.title);
    setIsEditing(true);
    setError(null);
  };

  const handleSave = () => {
    const validation = validateTitle(editValue);

    if (!validation.valid) {
      setError(validation.error || '无效的标题');
      return;
    }

    onUpdateTitle(conv.id, validation.sanitized!);
    setIsEditing(false);
    setError(null);
  };

  const handleCancel = () => {
    setEditValue(conv.title);
    setIsEditing(false);
    setError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  };

  const displayTitle = smartTruncate(conv.title, 30);
  const isTruncated = displayTitle !== conv.title;

  return (
    <div
      onClick={() => !isEditing && onLoad(conv.id)}
      className={cn(
        "group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-all border border-transparent",
        isActive
          ? "bg-[var(--bg-card)] border-[var(--border-default)] shadow-sm text-[var(--blue-default)]"
          : "hover:bg-[var(--bg-hover)] text-[var(--text-primary)]"
      )}
    >
      <div className="flex items-center gap-3 overflow-hidden flex-1 min-w-0">
        <MessageSquare size={14} className={isActive ? "text-[var(--blue-default)]" : "text-[var(--text-secondary)]"} />

        {isEditing ? (
          <div className="flex-1 min-w-0">
            <input
              ref={inputRef}
              type="text"
              value={editValue}
              onChange={(e) => {
                setEditValue(e.target.value);
                setError(null);
              }}
              onKeyDown={handleKeyDown}
              className={cn(
                "w-full px-2 py-1 text-[13px] font-medium border rounded outline-none transition-all",
                error
                  ? "border-red-500 bg-red-50 text-red-700"
                  : "border-[var(--border-default)] bg-white text-[var(--text-primary)] focus:border-blue-500 focus:ring-1 focus:ring-blue-200"
              )}
              maxLength={100}
              placeholder="输入对话标题..."
            />
            {error && (
              <p className="text-[10px] text-red-600 mt-1">{error}</p>
            )}
          </div>
        ) : (
          <span
            className={cn(
              "text-[13px] font-medium truncate transition-colors",
              isTruncated ? "cursor-help" : ""
            )}
            title={isTruncated ? conv.title : undefined}
          >
            {displayTitle}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {isEditing ? (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSave();
              }}
              className="p-1 hover:text-green-600 transition-colors"
              title="保存"
            >
              <Check size={12} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCancel();
              }}
              className="p-1 hover:text-gray-600 transition-colors"
              title="取消"
            >
              <X size={12} />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={handleStartEdit}
              className="p-1 hover:text-blue-600 transition-colors"
              title="编辑标题"
            >
              <Pencil size={12} />
            </button>
            <button
              onClick={(e) => onDelete(e, conv.id)}
              className="p-1 hover:text-red-600 transition-colors"
              title="删除对话"
            >
              <Trash2 size={12} />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const Sidebar: React.FC = () => {
  const {
    conversations,
    currentConversationId,
    loadConversation,
    createNewConversation,
    clearChat,
    deleteConversation,
    updateConversationTitle
  } = useChat();
  const { t } = useLanguage();

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm(t.deleteConfirm)) {
      deleteConversation(id);
    }
  };

  return (
    <div className="w-72 border-r border-[var(--border-default)] bg-[var(--bg-primary)] flex flex-col h-full overflow-hidden">
      <div className="p-4">
        <button
          onClick={createNewConversation}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--green-default)] text-white rounded-md hover:bg-[var(--green-hover)] transition-all text-sm font-medium shadow-sm"
        >
          <Plus size={16} />
          {t.newDiscussion}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-2">
          <History size={12} />
          {t.recentDiscussions}
        </div>

        {conversations.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-[var(--text-muted)] italic">
            {t.noHistory}
          </div>
        ) : (
          conversations.map(conv => (
            <ConversationItem
              key={conv.id}
              conv={conv}
              isActive={currentConversationId === conv.id}
              onLoad={loadConversation}
              onDelete={handleDelete}
              onUpdateTitle={updateConversationTitle}
            />
          ))
        )}
      </div>

      <div className="p-4 border-t border-[var(--border-default)] bg-[var(--bg-card)]">
        <button
          onClick={clearChat}
          className="w-full text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center justify-center gap-2"
        >
          {t.resetSession}
        </button>
      </div>
    </div>
  );
};

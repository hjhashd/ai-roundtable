"use client";

import React, { useState, useRef, useEffect } from "react";
import { Message } from "@/types/chat";
import { USER_MODEL } from "@/constants";
import { motion } from "motion/react";
import { Pencil, Check, X } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";

interface UserMessageProps {
  message: Message;
  onEdit?: (content: string) => void;
}

export const UserMessage: React.FC<UserMessageProps> = ({ message, onEdit }) => {
  const model = USER_MODEL;
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const editRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing && editRef.current) {
      editRef.current.focus();
      editRef.current.setSelectionRange(editText.length, editText.length);
    }
  }, [editing]);

  const handleSave = () => {
    if (editText.trim() && editText !== message.content) {
      onEdit?.(editText);
    }
    setEditing(false);
  };

  const handleCancel = () => {
    setEditText(message.content);
    setEditing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-full mb-4 justify-end"
    >
      <div className="max-w-[80%] flex flex-col items-end">
        {/* Header */}
        <div className="flex items-center gap-2 mb-1.5 px-1">
          <span className="text-[10px] text-[var(--text-muted)] font-mono">
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: model.color }}
          >
            {model.name}
          </span>
        </div>

        {/* Message Bubble */}
        {editing ? (
          <div className="w-full bg-[var(--bg-card)] border border-[var(--blue-default)] rounded-2xl shadow-sm overflow-hidden">
            <textarea
              ref={editRef}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full bg-transparent p-4 text-[14px] leading-relaxed outline-none resize-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              rows={4}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  handleSave();
                }
                if (e.key === 'Escape') {
                  handleCancel();
                }
              }}
            />
            <div className="flex items-center justify-end gap-2 px-3 pb-3">
              <button
                onClick={handleCancel}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium
                  border border-[var(--border-default)] text-[var(--text-secondary)]
                  hover:bg-[var(--bg-hover)] transition-colors"
              >
                <X size={12} />
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!editText.trim()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium
                  bg-[var(--blue-default)] text-white
                  hover:opacity-90 disabled:opacity-50 transition-all"
              >
                <Check size={12} />
                Save
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="user-message-bubble px-4 py-2.5 text-[14px] leading-relaxed shadow-sm">
              <div className="whitespace-pre-wrap">{message.content}</div>
            </div>
            <div className="mt-1 px-1 flex items-center gap-1">
              {onEdit && !editing && (
                <button
                  onClick={() => { setEditText(message.content); setEditing(true); }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium
                    border border-[var(--border-default)] text-[var(--text-muted)]
                    hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]
                    transition-all duration-150"
                >
                  <Pencil size={12} />
                  Edit
                </button>
              )}
              <CopyButton text={message.content} />
            </div>
          </>
        )}

        {/* Round indicator */}
        {message.round > 0 && !editing && (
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

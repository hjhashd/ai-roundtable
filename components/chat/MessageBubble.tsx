"use client";

import React from "react";
import { Message } from "@/types/chat";
import { UserMessage } from "./UserMessage";
import { AIMessage } from "./AIMessage";

interface MessageBubbleProps {
  message: Message;
  onRetry?: () => void;
  onRetryWithModel?: () => void;
  onEdit?: (content: string) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  onRetry,
  onRetryWithModel,
  onEdit,
}) => {
  if (message.role === "user") {
    return <UserMessage message={message} onEdit={onEdit} />;
  }

  return <AIMessage message={message} onRetry={onRetry} onRetryWithModel={onRetryWithModel} />;
};

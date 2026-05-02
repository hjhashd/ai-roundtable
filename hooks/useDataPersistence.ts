"use client";
import { useEffect, useState } from 'react';
import { Message, Conversation } from '@/types/chat';
import * as db from '@/lib/db';

export function useDataPersistence() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await db.getAllConversations();
        setConversations(data.sort((a, b) => b.updatedAt - a.updatedAt));
      } catch (e) {
        console.error("Failed to load conversations", e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const saveConversation = async (conversation: Conversation) => {
    await db.saveConversation(conversation);
    setConversations(prev => {
      const exists = prev.find(c => c.id === conversation.id);
      if (exists) {
        return prev.map(c => c.id === conversation.id ? conversation : c).sort((a, b) => b.updatedAt - a.updatedAt);
      }
      return [conversation, ...prev];
    });
  };

  const deleteConversation = async (id: string) => {
    await db.deleteConversation(id);
    setConversations(prev => prev.filter(c => c.id !== id));
  };

  return {
    conversations,
    loading,
    saveConversation,
    deleteConversation,
    saveMessage: db.saveMessage,
    getMessages: db.getMessagesByConversation
  };
}

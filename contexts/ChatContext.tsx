"use client";
import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { Message, AIModel, ChatState, Conversation, ProviderType, ModelProvider } from '@/types/chat';
import { SUPPORTED_MODELS } from '@/constants';
import { useDataPersistence } from '@/hooks/useDataPersistence';
import { useProviderConfig } from '@/hooks/useProviderConfig';
import { smartTruncate } from '@/lib/utils/text-truncation';

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}-${Math.random().toString(36).substring(2, 15)}`;
}

interface ChatContextType extends ChatState {
  addMessage: (message: Partial<Message>) => string;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  editUserMessage: (id: string, content: string) => void;
  changeMessageModel: (id: string, modelId: string, provider: ProviderType) => void;
  startNewRound: (userPrompt: string) => void;
  setModels: (modelIds: string[]) => void;
  clearChat: () => void;
  nextSpeaker: () => void;
  setStreaming: (streaming: boolean) => void;
  conversations: Conversation[];
  loadConversation: (id: string) => Promise<void>;
  createNewConversation: () => void;
  deleteConversation: (id: string) => Promise<void>;
  updateConversationTitle: (conversationId: string, newTitle: string) => void;
  getActiveModelInfo: (modelId: string) => { provider: ModelProvider; model: AIModel } | null;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { conversations, saveConversation, saveMessage, getMessages, deleteConversation } = useDataPersistence();
  const { availableModels } = useProviderConfig();
  
  const [state, setState] = useState<ChatState>({
    messages: [],
    activeModels: [],
    currentConversationId: null,
    isStreaming: false,
    currentRound: 0,
    speakerQueue: [],
    currentSpeakerIndex: -1,
  });

  const createNewConversation = useCallback(() => {
    const id = generateId();
    const newConv: Conversation = {
      id,
      title: 'New Discussion',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      selectedModels: state.activeModels.map(m => m.id),
      currentRound: 0,
      status: 'idle'
    };
    saveConversation(newConv);
    setState(prev => ({
      ...prev,
      currentConversationId: id,
      messages: [],
      currentRound: 0,
      speakerQueue: [],
      currentSpeakerIndex: -1
    }));
  }, [state.activeModels, saveConversation]);

  const loadConversation = useCallback(async (id: string) => {
    const conv = conversations.find(c => c.id === id);
    if (!conv) return;

    const msgs = await getMessages(id);
    const active = SUPPORTED_MODELS.filter(m => conv.selectedModels.includes(m.id));

    setState({
      messages: msgs.sort((a, b) => a.createdAt - b.createdAt),
      activeModels: active,
      currentConversationId: id,
      isStreaming: false,
      currentRound: conv.currentRound,
      speakerQueue: [],
      currentSpeakerIndex: -1
    });

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('conversationId', id);
      window.history.pushState({ conversationId: id }, '', url.toString());
    }
  }, [conversations, getMessages]);

  const addMessage = useCallback((msg: Partial<Message>) => {
    const newMessage: Message = {
      id: generateId(),
      conversationId: state.currentConversationId || 'default',
      role: 'assistant',
      content: '',
      round: state.currentRound,
      createdAt: Date.now(),
      ...msg,
    };
    
    setState(prev => ({
      ...prev,
      messages: [...prev.messages, newMessage]
    }));
    
    if (newMessage.isStreaming === false || newMessage.role === 'user') {
      saveMessage(newMessage);
    }
    
    return newMessage.id;
  }, [state.currentConversationId, state.currentRound, saveMessage]);

  const updateMessage = useCallback((id: string, updates: Partial<Message>) => {
    setState(prev => {
      const updatedMessages = prev.messages.map(m => m.id === id ? { ...m, ...updates } : m);
      const updatedMsg = updatedMessages.find(m => m.id === id);

      if (updatedMsg && (updates.isStreaming === false || (updatedMsg.isStreaming === false && updates.content))) {
        saveMessage(updatedMsg);
      }
      return { ...prev, messages: updatedMessages };
    });
  }, [saveMessage]);

  const editUserMessage = useCallback((id: string, content: string) => {
    setState(prev => {
      const updatedMessages = prev.messages.map(m =>
        m.id === id ? { ...m, content } : m
      );
      const msg = updatedMessages.find(m => m.id === id);
      if (msg) saveMessage(msg);
      return { ...prev, messages: updatedMessages };
    });
  }, [saveMessage]);

  const changeMessageModel = useCallback((id: string, modelId: string, provider: ProviderType) => {
    setState(prev => {
      const updatedMessages = prev.messages.map(m =>
        m.id === id ? { ...m, modelId, provider } : m
      );
      const msg = updatedMessages.find(m => m.id === id);
      if (msg) saveMessage(msg);
      return { ...prev, messages: updatedMessages };
    });
  }, [saveMessage]);

  const setModels = useCallback((modelIds: string[]) => {
    let active: AIModel[] = SUPPORTED_MODELS.filter(m => modelIds.includes(m.id));
    
    if (active.length < modelIds.length) {
      const missingIds = modelIds.filter(id => !active.some(m => m.id === id));
      const dynamicModels: AIModel[] = missingIds.map(modelId => {
        let provider: ProviderType = 'siliconflow';
        for (const [p, models] of Object.entries(availableModels)) {
          if (models.includes(modelId)) {
            provider = p as ProviderType;
            break;
          }
        }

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
          provider,
          color: providerColors[provider]?.color || '#57606a',
          bgColor: providerColors[provider]?.bgColor || '#f3f4f6',
          borderColor: providerColors[provider]?.borderColor || '#e5e7eb',
          description: `${provider} model`,
        };
      });
      active = [...active, ...dynamicModels];
    }
    
    setState(prev => ({ ...prev, activeModels: active }));
  }, [availableModels]);

  const clearChat = useCallback(() => {
    setState(prev => ({
      ...prev,
      messages: [],
      currentRound: 0,
      speakerQueue: [],
      currentSpeakerIndex: -1,
      currentConversationId: null
    }));
  }, []);

  const startNewRound = useCallback((userPrompt: string) => {
    let convId = state.currentConversationId;

    if (!convId) {
      convId = generateId();
      const newConv: Conversation = {
        id: convId,
        title: smartTruncate(userPrompt, 30),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        selectedModels: state.activeModels.map(m => m.id),
        currentRound: 1,
        status: 'discussing'
      };
      saveConversation(newConv);
    } else {
       const conv = conversations.find(c => c.id === convId);
       if (conv) {
         saveConversation({
           ...conv,
           currentRound: state.currentRound + 1,
           updatedAt: Date.now()
         });
       }
    }

    const userMsg: Message = {
      id: generateId(),
      conversationId: convId,
      role: 'user',
      content: userPrompt,
      round: state.currentRound + 1,
      createdAt: Date.now(),
    };

    saveMessage(userMsg);

    setState(prev => ({
      ...prev,
      currentConversationId: convId,
      messages: [...prev.messages, userMsg],
      currentRound: prev.currentRound + 1,
      speakerQueue: prev.activeModels.map(m => m.id),
      currentSpeakerIndex: 0,
    }));
  }, [state.activeModels, state.currentConversationId, state.currentRound, saveConversation, saveMessage, conversations]);

  const nextSpeaker = useCallback(() => {
    setState(prev => {
      const nextIndex = prev.currentSpeakerIndex + 1;
      if (nextIndex < prev.speakerQueue.length) {
        return { ...prev, currentSpeakerIndex: nextIndex };
      }
      return { ...prev, currentSpeakerIndex: -1, isStreaming: false };
    });
  }, []);

  const setStreaming = useCallback((streaming: boolean) => {
    setState(prev => ({ ...prev, isStreaming: streaming }));
  }, []);

  const getActiveModelInfo = useCallback((modelId: string) => {
    const model = SUPPORTED_MODELS.find(m => m.id === modelId);
    if (!model) return null;
    return {
      provider: model.provider,
      model,
    };
  }, []);

  const updateConversationTitle = useCallback((conversationId: string, newTitle: string) => {
    const conv = conversations.find(c => c.id === conversationId);
    if (!conv) return;

    saveConversation({
      ...conv,
      title: newTitle,
      updatedAt: Date.now()
    });
  }, [conversations, saveConversation]);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.conversationId) {
        loadConversation(event.state.conversationId);
      }
    };

    window.addEventListener('popstate', handlePopState);

    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const conversationIdFromUrl = urlParams.get('conversationId');
      if (conversationIdFromUrl && !state.currentConversationId) {
        loadConversation(conversationIdFromUrl);
      }
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [loadConversation, state.currentConversationId]);

  return (
    <ChatContext.Provider value={{
      ...state,
      addMessage,
      updateMessage,
      editUserMessage,
      startNewRound,
      setModels,
      clearChat,
      nextSpeaker,
      setStreaming,
      conversations,
      loadConversation,
      createNewConversation,
      deleteConversation,
      updateConversationTitle,
      getActiveModelInfo,
      changeMessageModel,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within a ChatProvider');
  return context;
};

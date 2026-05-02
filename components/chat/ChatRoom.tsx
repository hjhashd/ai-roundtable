"use client";
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useChat } from '@/contexts/ChatContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { MessageBubble } from './MessageBubble';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Send, Play, SquareX, Settings, Plus, Bot, X, Zap, Cpu, Lock } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { SUPPORTED_MODELS } from '@/constants';
import { useStreamingChat } from '@/hooks/useStreamingChat';
import { useProviderConfig } from '@/hooks/useProviderConfig';
import { Sidebar } from '@/components/layout/Sidebar';
import { cn } from '@/lib/utils';
import { Message, ProviderType } from '@/types/chat';

export const ChatRoom: React.FC = () => {
  const {
    messages,
    activeModels,
    startNewRound,
    addMessage,
    updateMessage,
    editUserMessage,
    changeMessageModel,
    speakerQueue,
    currentSpeakerIndex,
    nextSpeaker,
    setStreaming,
    clearChat,
    isStreaming: contextIsStreaming,
    setModels,
  } = useChat();
  const { t, language } = useLanguage();
  const { apiKeys, availableModels, activeModels: configuredActiveModels } = useProviderConfig();

  const [input, setInput] = React.useState('');
  const [isCurrentlyStreaming, setIsCurrentlyStreaming] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [retryModelPicker, setRetryModelPicker] = useState<{ open: boolean; messageId: string | null; currentModelId: string | null }>({ open: false, messageId: null, currentModelId: null });
  const scrollRef = useRef<HTMLDivElement>(null);
  const isProcessing = useRef(false);
  const shouldAutoScroll = useRef(true);
  const streamingMsgIdRef = useRef<string | null>(null);
  const streamingContentRef = useRef<string>('');
  const streamingThinkingRef = useRef<string>('');
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const streamModelRef = useRef<((modelId: string, existingMsgId?: string) => Promise<boolean>) | null>(null);

  const { sendMessage, cancelStream } = useStreamingChat({
    apiKeys,
    onChunk: (chunk) => {
      if (streamingMsgIdRef.current) {
        if (chunk.content) {
          streamingContentRef.current += chunk.content;
        }
        if (chunk.thinkingContent) {
          streamingThinkingRef.current += chunk.thinkingContent;
        }
        updateMessage(streamingMsgIdRef.current, {
          content: streamingContentRef.current,
          thinkingContent: streamingThinkingRef.current || undefined,
        });
      }
    },
  });

  useEffect(() => {
    if (scrollRef.current && shouldAutoScroll.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    shouldAutoScroll.current = scrollHeight - scrollTop - clientHeight < 60;
  }, []);

  const getModelInfo = (modelId: string) => {
    const predefined = SUPPORTED_MODELS.find(m => m.id === modelId);
    if (predefined) return predefined;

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
  };

  // --- Core streaming function, used by both the queue flow and individual retry ---
  const streamModel = useCallback(async (modelId: string, existingMsgId?: string): Promise<boolean> => {
    const model = getModelInfo(modelId);
    isProcessing.current = true;
    setStreaming(true);
    setIsCurrentlyStreaming(true);

    let msgId: string;
    if (existingMsgId) {
      msgId = existingMsgId;
      updateMessage(msgId, { content: '', isStreaming: true, error: undefined });
    } else {
      msgId = addMessage({
        modelId,
        provider: model.provider,
        isStreaming: true,
        content: '',
      });
    }

    streamingMsgIdRef.current = msgId;
    streamingContentRef.current = '';
    streamingThinkingRef.current = '';

    const systemPrompt = language === 'zh'
      ? `你是${model.name}，一位参与圆桌讨论的专家。
        分析用户的提示以及本轮中其他参与者的上下文。
        保持专业，必要时提出批评，并提供独特的见解。
        如果其他人已经发言，简要认可他们的观点，并在此基础上进行补充或提出质疑。
        保持回复简洁但有影响力。`
      : `You are ${model.name}, a specialist participating in a roundtable discussion.
        Analyze the user's prompt and the context of previous contributors in this round.
        Be professional, critical if necessary, and offer unique insights.
        If others have spoken, acknowledge their points briefly and build upon or challenge them.
        Keep your response concise but impactful.`;

    const history = (messagesRef.current)
      .filter((m: Message) => {
        if (m.isStreaming) return false;
        if (existingMsgId && m.id === existingMsgId) return false;
        return true;
      })
      .map(m => ({
        role: m.role,
        content: m.content,
        modelId: m.modelId,
      }));

    try {
      const result = await sendMessage(modelId, model.provider, history, systemPrompt);

      updateMessage(msgId, {
        content: result.content || streamingContentRef.current,
        thinkingContent: result.thinkingContent || streamingThinkingRef.current || undefined,
        isStreaming: false,
        usage: result.usage,
        finishReason: result.finishReason,
      });

      streamingMsgIdRef.current = null;
      isProcessing.current = false;
      setIsCurrentlyStreaming(false);
      setStreaming(false);
      return true;
    } catch (e: any) {
      const errorMsg = e.code === 'UNAUTHORIZED'
        ? `[${model.name}] API Key invalid. Please check settings.`
        : `[${model.name}] ${t.errorGenerating}`;

      updateMessage(msgId, {
        content: errorMsg,
        isStreaming: false,
        error: e.message,
      });

      streamingMsgIdRef.current = null;
      isProcessing.current = false;
      setIsCurrentlyStreaming(false);
      setStreaming(false);
      return false;
    }
  }, [language, sendMessage, addMessage, updateMessage, t.errorGenerating]);

  streamModelRef.current = streamModel;

  // --- Queue-driven AI triggers (normal round flow) ---
  useEffect(() => {
    if (speakerQueue.length > 0 && currentSpeakerIndex >= 0 && currentSpeakerIndex < speakerQueue.length && !isProcessing.current) {
      const modelId = speakerQueue[currentSpeakerIndex];
      streamModelRef.current?.(modelId).then(success => {
        if (success) {
          setTimeout(() => nextSpeaker(), 1500);
        } else {
          nextSpeaker();
        }
      });
    }
  }, [currentSpeakerIndex, speakerQueue, nextSpeaker]);

  const handleSend = () => {
    if (!input.trim() || activeModels.length === 0 || isProcessing.current) return;
    startNewRound(input);
    setInput('');
  };

  const handleStop = () => {
    cancelStream();
    isProcessing.current = false;
    setIsCurrentlyStreaming(false);
    if (streamingMsgIdRef.current) {
      updateMessage(streamingMsgIdRef.current, {
        content: streamingContentRef.current,
        isStreaming: false,
      });
    }
    streamingMsgIdRef.current = null;
    streamingContentRef.current = '';
    // also clear remaining speakers from the queue
    nextSpeaker();
  };

  const handleRetry = useCallback(async (message: Message, newModelId?: string) => {
    if (isProcessing.current) return;
    const modelId = newModelId || message.modelId;
    if (!modelId) return;
    await streamModel(modelId, message.id);
  }, [streamModel]);

  const openRetryModelPicker = useCallback((message: Message) => {
    setRetryModelPicker({ open: true, messageId: message.id, currentModelId: message.modelId || null });
  }, []);

  const closeRetryModelPicker = useCallback(() => {
    setRetryModelPicker({ open: false, messageId: null, currentModelId: null });
  }, []);

  const handleRetryWithModel = useCallback((modelId: string) => {
    if (!retryModelPicker.messageId) return;
    const msg = messagesRef.current.find(m => m.id === retryModelPicker.messageId);
    if (!msg) return;

    const model = getModelInfo(modelId);
    if (modelId !== msg.modelId) {
      changeMessageModel(msg.id, modelId, model.provider as ProviderType);
    }
    closeRetryModelPicker();
    handleRetry({ ...msg, modelId, provider: model.provider }, modelId);
  }, [retryModelPicker.messageId, handleRetry, closeRetryModelPicker, changeMessageModel]);

  const toggleModel = (modelId: string) => {
    const currentIds = activeModels.map(m => m.id);
    if (currentIds.includes(modelId)) {
      setModels(currentIds.filter(id => id !== modelId));
    } else {
      setModels([...currentIds, modelId]);
    }
  };

  const hasProviderKey = (provider: string): boolean => !!apiKeys[provider as keyof typeof apiKeys];

  const providerGroups = [
    { provider: 'gemini', label: 'Google Gemini' },
    { provider: 'deepseek', label: 'DeepSeek' },
    { provider: 'kimi', label: 'Kimi (Moonshot)' },
    { provider: 'siliconflow', label: 'SiliconFlow' },
  ];

  return (
    <div className="flex h-screen w-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 bg-[var(--bg-secondary)]">
        {/* Header */}
        <header className="h-16 border-b border-[var(--border-default)] px-6 flex items-center justify-between bg-[var(--bg-header)]/80 backdrop-blur-sm z-10 sticky top-0">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">{t.expertRoundtable}</h1>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--emerald-bg)] border border-[var(--emerald-border)]">
              <span className="w-2 h-2 rounded-full bg-[var(--emerald-dot)]"></span>
              <span className="text-xs font-medium text-[var(--emerald-text)] tracking-wide">{t.activeSession}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/settings"
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] rounded-md transition-colors"
            >
              <Settings size={16} /> Settings
            </Link>
            <ThemeToggle />
            <LanguageSwitcher />
            <button
              onClick={clearChat}
              className="px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] rounded-md transition-colors border border-[var(--border-default)]"
            >
              {t.newThread}
            </button>
          </div>
        </header>

        {/* Chat Area */}
        <main className="flex-1 overflow-hidden flex flex-col">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-6 scroll-smooth"
          >
            <div className="max-w-4xl mx-auto w-full">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-12 mt-20">
                  <div className="w-16 h-16 bg-[var(--bg-primary)] rounded-full flex items-center justify-center mb-6 text-[var(--text-muted)] border border-[var(--border-default)]">
                    <Play size={24} fill="currentColor" />
                  </div>
                  <h2 className="text-2xl font-bold text-[var(--text-heading)] mb-3">{t.beginConsultation}</h2>
                  <p className="text-[var(--text-secondary)] max-w-sm text-sm">
                    {t.consultationDescription}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {messages.map(msg => (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      onRetry={msg.role === 'assistant' && !msg.isStreaming ? () => handleRetry(msg) : undefined}
                      onRetryWithModel={msg.role === 'assistant' && !msg.isStreaming ? () => openRetryModelPicker(msg) : undefined}
                      onEdit={msg.role === 'user' ? (content: string) => editUserMessage(msg.id, content) : undefined}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Input Area */}
          <div className="p-4 bg-gradient-to-t from-[var(--bg-secondary)] via-[var(--bg-secondary)] to-transparent pt-10">
            <div className="max-w-4xl mx-auto relative">

              {/* Model Chips & Selector */}
              <div className="flex items-center gap-2 mb-2 relative flex-wrap">
                {activeModels.map(model => (
                  <div
                    key={model.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border shadow-sm"
                    style={{
                      backgroundColor: model.bgColor,
                      color: model.color,
                      borderColor: model.borderColor,
                    }}
                  >
                    <Bot size={14} />
                    {model.name}
                    <button
                      onClick={() => toggleModel(model.id)}
                      className="hover:bg-black/10 rounded-full p-0.5 ml-1 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}

                <button
                  onClick={() => setShowModelPicker(!showModelPicker)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--emerald-dot)] hover:text-[var(--emerald-text)] text-sm font-medium shadow-sm transition-colors"
                >
                  <Plus size={14} /> {t.addPanelist}
                </button>

                {/* Model Picker Popover */}
                {showModelPicker && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute bottom-full left-0 mb-3 w-80 bg-[var(--bg-card)] rounded-xl shadow-xl shadow-black/5 border border-[var(--border-default)] overflow-hidden z-50"
                  >
                    <div className="p-3 bg-[var(--bg-primary)] border-b border-[var(--border-default)] flex justify-between items-center">
                      <span className="text-xs font-bold text-[var(--text-secondary)] tracking-wider">{t.selectModel}</span>
                      <button
                        onClick={() => setShowModelPicker(false)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto p-2">
                      {providerGroups.map((group) => {
                        const isConfigured = hasProviderKey(group.provider);
                        if (!isConfigured) return null;

                        const providerActiveModels = configuredActiveModels.filter(id => {
                          const model = getModelInfo(id);
                          return model.provider === group.provider;
                        });

                        if (providerActiveModels.length === 0) return null;

                        return (
                          <div key={group.provider} className="mb-3 last:mb-0">
                            <div className="text-[10px] font-bold text-[var(--text-muted)] mb-1.5 px-2 uppercase">{group.label}</div>
                            <div className="space-y-0.5">
                              {providerActiveModels.map(modelId => {
                                const model = getModelInfo(modelId);
                                const isActive = activeModels.some(m => m.id === modelId);
                                return (
                                  <button
                                    key={modelId}
                                    disabled={!isConfigured}
                                    onClick={() => isConfigured && toggleModel(modelId)}
                                    className={cn(
                                      "w-full flex items-center justify-between px-2 py-2 rounded-lg text-sm text-left transition-colors",
                                      !isConfigured ? 'text-[var(--text-muted)] cursor-not-allowed opacity-60' : 'hover:bg-[var(--bg-hover)] text-[var(--text-primary)]',
                                      isActive ? 'bg-[var(--emerald-bg)] text-[var(--emerald-text)] font-medium hover:bg-[var(--emerald-bg)]' : ''
                                    )}
                                  >
                                    <span className="flex items-center gap-2">
                                      {!isConfigured ? <Lock size={14} /> : (isActive ? <Zap size={14} className="text-[var(--emerald-dot)]" /> : <Cpu size={14} />)}
                                      {model.name}
                                    </span>
                                    {isActive && <span className="text-[10px] bg-[var(--emerald-bg)] text-[var(--emerald-text)] px-1.5 py-0.5 rounded">Active</span>}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Textarea */}
              <div className="relative bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-[var(--green-default)]/20 focus-within:border-[var(--green-default)] transition-all">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.placeholder}
                  className="w-full bg-transparent min-h-[60px] max-h-[200px] p-4 pr-24 outline-none resize-none text-[15px] placeholder:text-[var(--text-muted)]"
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />

                <div className="absolute right-3 bottom-3 flex items-center gap-2">
                  {isCurrentlyStreaming && (
                    <button
                      onClick={handleStop}
                      className="flex items-center gap-2 px-4 py-1.5 bg-[var(--danger-bg)] text-white rounded-md hover:bg-[var(--danger-hover)] transition-all shadow-sm text-sm font-semibold"
                    >
                      <SquareX size={14} />
                      Stop
                    </button>
                  )}
                  <span className="text-[10px] text-[var(--text-muted)] bg-[var(--bg-primary)] px-1.5 py-0.5 rounded border border-[var(--border-default)] hidden sm:inline-block">
                    Enter to send
                  </span>
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || activeModels.length === 0 || isProcessing.current}
                    className="flex items-center justify-center bg-[var(--bg-hover)] hover:bg-[var(--green-default)] hover:text-white text-[var(--text-secondary)] p-2 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>

              <div className="text-center text-xs text-[var(--text-muted)] mt-3 font-medium">
                {language === 'zh' ? 'AI 可能会犯错，请核实重要信息。' : 'AI may make mistakes. Please verify important information.'}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Retry Model Picker Modal */}
      {retryModelPicker.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={closeRetryModelPicker}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[var(--bg-card)] rounded-xl shadow-2xl border border-[var(--border-default)] w-96 max-h-[70vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[var(--border-default)] flex justify-between items-center">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {language === 'zh' ? '选择重试模型' : 'Select Model to Retry'}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {language === 'zh' ? '使用其他模型重新生成这条回复' : 'Regenerate this response with a different model'}
                </p>
              </div>
              <button
                onClick={closeRetryModelPicker}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-3 space-y-3">
              {providerGroups.map((group) => {
                const isConfigured = hasProviderKey(group.provider);
                if (!isConfigured) return null;

                const providerActiveModels = configuredActiveModels.filter(id => {
                  const model = getModelInfo(id);
                  return model.provider === group.provider;
                });

                if (providerActiveModels.length === 0) return null;

                return (
                  <div key={group.provider}>
                    <div className="text-[10px] font-bold text-[var(--text-muted)] mb-1.5 px-1 uppercase">{group.label}</div>
                    <div className="space-y-1">
                      {providerActiveModels.map(modelId => {
                        const model = getModelInfo(modelId);
                        const isCurrent = retryModelPicker.currentModelId === modelId;
                        return (
                          <button
                            key={modelId}
                            onClick={() => handleRetryWithModel(modelId)}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm text-left transition-colors border",
                              isCurrent
                                ? 'bg-[var(--emerald-bg)] border-[var(--emerald-border)] text-[var(--emerald-text)]'
                                : 'hover:bg-[var(--bg-hover)] border-transparent text-[var(--text-primary)]'
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: model.color }} />
                              {model.name}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] bg-[var(--emerald-bg)] text-[var(--emerald-text)] px-1.5 py-0.5 rounded font-medium">
                                {language === 'zh' ? '当前' : 'Current'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-3 border-t border-[var(--border-default)] bg-[var(--bg-primary)]">
              <button
                onClick={() => retryModelPicker.currentModelId && handleRetryWithModel(retryModelPicker.currentModelId)}
                className="w-full py-2 rounded-lg text-sm font-medium bg-[var(--bg-hover)] hover:bg-[var(--green-default)] hover:text-white text-[var(--text-secondary)] transition-colors"
              >
                {language === 'zh' ? '使用当前模型重试' : 'Retry with Current Model'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

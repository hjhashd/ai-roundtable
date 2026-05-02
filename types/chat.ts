import { ProviderType, StreamChunk, TokenUsage, StreamError } from './provider';

export type Role = 'user' | 'assistant' | 'system';

export type ModelProvider = ProviderType | `custom_${string}`;

export interface AIModel {
  id: string;
  name: string;
  provider: ModelProvider;
  color: string;
  bgColor: string;
  borderColor: string;
  description?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: Role;
  modelId?: string;
  provider?: ProviderType | string;
  content: string;
  thinkingContent?: string;
  round: number;
  createdAt: number;
  isStreaming?: boolean;
  usage?: TokenUsage;
  finishReason?: string;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  selectedModels: string[];
  currentRound: number;
  status: 'idle' | 'discussing' | 'waiting_for_user';
}

export interface ChatState {
  messages: Message[];
  activeModels: AIModel[];
  currentConversationId: string | null;
  isStreaming: boolean;
  currentRound: number;
  speakerQueue: string[];
  currentSpeakerIndex: number;
}

export interface ChatRequest {
  modelId: string;
  provider: ProviderType | string;
  messages: { role: string; content: string }[];
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
  systemInstruction?: string;
}

export type { StreamChunk, TokenUsage, StreamError };
export type { ProviderType };

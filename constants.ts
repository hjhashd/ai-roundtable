import { AIModel } from './types/chat';

export const SUPPORTED_MODELS: AIModel[] = [
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    provider: 'gemini',
    color: '#15803d',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    description: 'Google multimodal expert'
  },
  {
    id: 'gemini-1.5-flash',
    name: 'Gemini 1.5 Flash',
    provider: 'gemini',
    color: '#15803d',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    description: 'Google fast multimodal model'
  },
  {
    id: 'gemini-2.0-flash',
    name: 'Gemini 2.0 Flash',
    provider: 'gemini',
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    description: 'Google next-gen fast model'
  },
  {
    id: 'deepseek-chat',
    name: 'DeepSeek Chat',
    provider: 'deepseek',
    color: '#0369a1',
    bgColor: '#f0f9ff',
    borderColor: '#bae6fd',
    description: 'DeepSeek flagship chat model'
  },
  {
    id: 'deepseek-reasoner',
    name: 'DeepSeek Reasoner',
    provider: 'deepseek',
    color: '#0284c7',
    bgColor: '#f0f9ff',
    borderColor: '#bae6fd',
    description: 'DeepSeek reasoning model'
  },
  {
    id: 'moonshot-v1-8k',
    name: 'Moonshot v1 8K',
    provider: 'kimi',
    color: '#7c3aed',
    bgColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    description: 'Kimi standard context model'
  },
  {
    id: 'moonshot-v1-32k',
    name: 'Moonshot v1 32K',
    provider: 'kimi',
    color: '#6d28d9',
    bgColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    description: 'Kimi extended context model'
  },
  {
    id: 'moonshot-v1-128k',
    name: 'Moonshot v1 128K',
    provider: 'kimi',
    color: '#5b21b6',
    bgColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    description: 'Kimi long context model'
  },
  {
    id: 'deepseek-ai/DeepSeek-V3',
    name: 'DeepSeek V3 (SF)',
    provider: 'siliconflow',
    color: '#c2410c',
    bgColor: '#fff7ed',
    borderColor: '#fed7aa',
    description: 'DeepSeek V3 via SiliconFlow'
  },
  {
    id: 'Qwen/Qwen2.5-72B-Instruct',
    name: 'Qwen 2.5 72B',
    provider: 'siliconflow',
    color: '#ea580c',
    bgColor: '#fff7ed',
    borderColor: '#fed7aa',
    description: 'Qwen 2.5 72B via SiliconFlow'
  },
];

export const USER_MODEL: AIModel = {
  id: 'user',
  name: 'Moderator',
  provider: 'gemini',
  color: '#4b5563',
  bgColor: '#f3f4f6',
  borderColor: '#e5e7eb'
};

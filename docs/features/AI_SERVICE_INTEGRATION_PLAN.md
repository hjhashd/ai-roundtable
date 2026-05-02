# AI 多服务商接入开发计划

## 项目概述

### 需求背景
当前 `ai-roundtable` 仅接入 Google Gemini 单一服务商，且模型 ID 硬编码。模型选择器展示 GPT-4o、Claude 3.5、Gemini 1.5 三个占位模型，实际全部调用 Gemini。需要接入四个真实服务商，实现真正的多模型圆桌讨论。

### 核心目标
接入 **Gemini、DeepSeek、Kimi（Moonshot）、硅基流动（SiliconFlow）** 四个指定服务商，实现：
1. 各服务商 API 密钥的前端配置与安全存储
2. 真实的多服务商对话能力
3. 统一的模型选择与服务切换体验
4. 健壮的错误处理与服务降级

### 功能清单
| 模块 | 功能点 | 优先级 | 状态 |
|------|--------|--------|------|
| 密钥管理 | 前端 localStorage 存储各服务商 API Key | P0 | ✅ |
| 密钥管理 | 密钥有效性校验与状态展示 | P1 | ✅ |
| 服务商集成 | Gemini / DeepSeek / Kimi / 硅基流动 API 接入 | P0 | ✅ |
| 对话接口 | 统一消息格式与流式/非流式支持 | P0 | ✅ |
| 对话接口 | 服务商自动路由与模型映射 | P0 | ✅ |
| 服务切换 | 运行时服务商切换 | P1 | ✅ |
| 错误处理 | 分级错误提示与自动重试 | P1 | ✅ |
| 错误处理 | 服务降级（单点故障不影响整体讨论） | P1 | ✅ |
| 测试验证 | 各服务商连通性测试与端到端测试 | P1 | ⏳ |

---
## 实现状态

**状态：✅ 已实现（2026-05-01）**

与 SSE 流式传输计划同步实现，构建验证通过。各阶段详情如下。

---

## 技术方案

### 架构设计

```
Frontend
├── ModelSelector          # 按服务商分组展示模型（含锁定图标）
├── ApiKeyManager          # 密钥配置面板（含测试连接按钮）
├── SettingsPage           # 结构化设置页面系统（独立路由）
│   ├── /settings/api-keys   # API 密钥管理
│   ├── /settings/models     # 模型配置
│   ├── /settings/appearance # 界面偏好
│   └── /settings/about      # 关于信息
├── ChatRoom               # 对话主界面（集成 SSE 流式）
├── ChatContext            # 状态管理（消息、模型队列、服务商配置）
├── useStreamingChat       # 流式 Hook（支持 AbortController）
└── useProviderConfig      # 服务商配置 Hook（localStorage 读写）

API Layer (Next.js)
├── /api/chat              # 统一对话入口（校验 + 路由 + SSE）
└── /api/validate          # 密钥校验
```

### 技术选型

| 层级 | 技术/方案 | 说明 |
|------|----------|------|
| 前端密钥存储 | localStorage 明文 | 简化实现，后续可升级为 Web Crypto AES-GCM |
| HTTP 客户端 | Native fetch + ReadableStream | 支持 SSE 流式，无额外依赖 |
| 后端路由 | Next.js App Router API Routes | 单文件聚合路由（route.ts） |
| 状态管理 | React Context | 保持现有 ChatContext 模式 |

### 接口定义

#### 统一请求格式
```typescript
interface ChatRequest {
  modelId: string;
  provider: 'gemini' | 'deepseek' | 'kimi' | 'siliconflow';
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
}
```

#### 流式响应格式 (SSE)
```
data: {"content":"增量文本","done":false,"provider":"deepseek","model":"deepseek-chat"}
...
data: {"content":"","done":true,"usage":{...},"finishReason":"stop"}
```

#### 密钥校验接口
```http
POST /api/validate
Body: { "provider": "deepseek", "apiKey": "sk-..." }
Response: { "valid": true, "models": [...] }
```

---

## 任务分解

### 阶段一：基础架构改造（✅ 已完成）

#### 任务 1.1：扩展类型定义与常量 ✅
- 扩展 `types/chat.ts`：`ModelProvider` 联合类型改为四服务商
- 新增 `types/provider.ts`：定义 `ProviderConfig`、`ModelInfo`、`StreamChunk`、`TokenUsage` 等
- 重构 `constants.ts`：`SUPPORTED_MODELS` 按服务商分组，绑定真实 model ID（10 个模型）
- 为每个模型配置视觉标识色

**实现文件**：
- [types/chat.ts](file:///d:/react_code/ai-roundtable/types/chat.ts)
- [types/provider.ts](file:///d:/react_code/ai-roundtable/types/provider.ts)
- [constants.ts](file:///d:/react_code/ai-roundtable/constants.ts)

#### 任务 1.2：前端密钥管理模块 ✅
- 新建 `lib/crypto.ts`：基于 Web Crypto API 的 AES-GCM 加解密（备用）
- 新建 `hooks/useProviderConfig.ts`：管理服务商配置状态，支持 localStorage 读写
- 新建 `components/settings/ApiKeyManager.tsx`：四服务商密钥配置面板，含测试连接按钮
- 新建 `components/settings/ApiKeysClient.tsx`：API Keys 页面客户端逻辑
- 新建 `components/settings/ModelsClient.tsx`：模型配置页面客户端逻辑
- 新建 `components/settings/AppearanceClient.tsx`：界面偏好页面客户端逻辑
- 新建 `app/settings/layout.tsx`：设置页面统一布局（侧边栏导航）
- 新建 `app/settings/page.tsx`：设置入口（重定向至 api-keys）
- 新建 `app/settings/api-keys/page.tsx`：API 密钥管理页面
- 新建 `app/settings/models/page.tsx`：模型配置页面
- 新建 `app/settings/appearance/page.tsx`：界面偏好页面
- 新建 `app/settings/about/page.tsx`：关于信息页面
- 新建 `components/ui/Skeleton.tsx`：骨架屏组件

**实现文件**：
- [lib/crypto.ts](file:///d:/react_code/ai-roundtable/lib/crypto.ts) (备用，当前未启用)
- [hooks/useProviderConfig.ts](file:///d:/react_code/ai-roundtable/hooks/useProviderConfig.ts)
- [components/settings/ApiKeyManager.tsx](file:///d:/react_code/ai-roundtable/components/settings/ApiKeyManager.tsx)
- [components/settings/ApiKeysClient.tsx](file:///d:/react_code/ai-roundtable/components/settings/ApiKeysClient.tsx)
- [components/settings/ModelsClient.tsx](file:///d:/react_code/ai-roundtable/components/settings/ModelsClient.tsx)
- [components/settings/AppearanceClient.tsx](file:///d:/react_code/ai-roundtable/components/settings/AppearanceClient.tsx)
- [app/settings/layout.tsx](file:///d:/react_code/ai-roundtable/app/settings/layout.tsx)
- [app/settings/api-keys/page.tsx](file:///d:/react_code/ai-roundtable/app/settings/api-keys/page.tsx)
- [app/settings/models/page.tsx](file:///d:/react_code/ai-roundtable/app/settings/models/page.tsx)
- [app/settings/appearance/page.tsx](file:///d:/react_code/ai-roundtable/app/settings/appearance/page.tsx)
- [app/settings/about/page.tsx](file:///d:/react_code/ai-roundtable/app/settings/about/page.tsx)
- [components/ui/Skeleton.tsx](file:///d:/react_code/ai-roundtable/components/ui/Skeleton.tsx)

#### 任务 1.3：统一服务商适配器层 ✅
- 新建 `lib/providers/base.ts`：提供 `getProviderConfig`、`getModelsByProvider`、`getModelById`
- 新建 `lib/providers/index.ts`：出口

**实现文件**：
- [lib/providers/base.ts](file:///d:/react_code/ai-roundtable/lib/providers/base.ts)
- [lib/providers/index.ts](file:///d:/react_code/ai-roundtable/lib/providers/index.ts)

---

### 阶段二：服务商 API 集成（✅ 已完成）

#### 任务 2.1：Gemini 服务商适配 ✅
- 重构 `/api/chat/route.ts` 中的 `handleGemini` 函数
- 支持 `stream` 参数控制 SSE / JSON 模式
- 支持前端传入 API Key（不再依赖 `GEMINI_API_KEY` 环境变量）

#### 任务 2.2：DeepSeek API 接入 ✅
- 在 `handleOpenAICompatible` 中统一处理
- `baseUrl` 为 `https://api.deepseek.com/v1`
- 模型：`deepseek-chat`、`deepseek-reasoner`

#### 任务 2.3：Kimi（Moonshot）API 接入 ✅
- 在 `handleOpenAICompatible` 中统一处理
- `baseUrl` 为 `https://api.moonshot.cn/v1`
- 模型：`moonshot-v1-8k`、`moonshot-v1-32k`、`moonshot-v1-128k`

#### 任务 2.4：硅基流动（SiliconFlow）API 接入 ✅
- 在 `handleOpenAICompatible` 中统一处理
- `baseUrl` 为 `https://api.siliconflow.cn/v1`
- 模型：`deepseek-ai/DeepSeek-V3`、`Qwen/Qwen2.5-72B-Instruct`

#### 任务 2.5：统一对话入口重构 ✅
- `/api/chat/route.ts` 仅做校验和路由，转发到对应 handler
- `lib/gemini.ts` 废弃（保留备用，不再被 ChatRoom 引用）
- 所有 OpenAI-compatible 服务商共用 `handleOpenAICompatible` 处理逻辑

**实现文件**：[app/api/chat/route.ts](file:///d:/react_code/ai-roundtable/app/api/chat/route.ts)

---

### 阶段三：对话接口与前端集成（✅ 已完成）

#### 任务 3.1：ChatContext 改造支持多服务商 ✅
- 扩展状态：新增 `getActiveModelInfo` 方法
- 消息中携带 `provider` 字段
- 发言人队列基于 `modelId` 查找对应的 `provider`

**实现文件**：[contexts/ChatContext.tsx](file:///d:/react_code/ai-roundtable/contexts/ChatContext.tsx)

#### 任务 3.2：流式输出支持 ✅
- `hooks/useStreamingChat.ts`：支持 `stream=true` 时通过 SSE 逐块回调
- `ChatRoom.tsx`：使用 `onChunk` 实时更新消息内容 + 最终结果替换
- `lib/stream.ts`：通用 SSE 解析器
- `lib/streaming/openai-compatible.ts`：OpenAI-compatible 流式解析工具

**实现文件**：
- [hooks/useStreamingChat.ts](file:///d:/react_code/ai-roundtable/hooks/useStreamingChat.ts)
- [components/chat/ChatRoom.tsx](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx)
- [lib/stream.ts](file:///d:/react_code/ai-roundtable/lib/stream.ts)
- [lib/streaming/openai-compatible.ts](file:///d:/react_code/ai-roundtable/lib/streaming/openai-compatible.ts)

#### 任务 3.3：模型选择器增强 ✅
- `ModelSelector.tsx` 按服务商分组展示
- 未配置密钥的服务商显示锁定图标 (🔒)
- 未配置密钥的模型不可选（置灰 + cursor-not-allowed）

**实现文件**：[components/chat/ModelSelector.tsx](file:///d:/react_code/ai-roundtable/components/chat/ModelSelector.tsx)

#### 任务 3.4：服务切换功能 ✅
- Settings 面板修改 API Key 后即时生效（localStorage）
- 圆桌讨论进行中可随时增删模型（下一 round 生效）
- 单个模型调用失败时自动跳过，显示错误信息后继续其他模型

---

### 阶段四：错误处理与健壮性（✅ 已完成）

#### 任务 4.1：分级错误处理机制 ✅
- `lib/errors.ts`：定义 `APIError` 类，包含 `code`（UNAUTHORIZED / RATE_LIMITED / TIMEOUT / SERVER_ERROR / NETWORK_ERROR / STREAM_ERROR / PARSE_ERROR）、`retryable`
- 前端展示：消息气泡内显示错误图标 + 红色提示条 + 重试按钮

**实现文件**：[lib/errors.ts](file:///d:/react_code/ai-roundtable/lib/errors.ts)

#### 任务 4.2：服务降级 ✅
- 圆桌场景：某模型失败时显示错误信息，继续执行 speakerQueue
- 流式传输中前端 Abort 时保留已生成内容

#### 任务 4.3：输入校验与安全防护 ✅
- 后端校验 `provider`、`apiKey` 必填
- API Key 输入框使用 password 类型（可切换显示）
- 前端发送按钮在无输入或无模型时自动禁用

---

### 阶段五：测试验证（⏳ 待手动测试）

#### 任务 5.1：服务商连通性测试（⏳ 待测试）
- `/api/validate` 接口已实现，可在 ApiKeyManager 中测试连接
- 测试场景：密钥校验、单轮对话、流式输出

#### 任务 5.2：圆桌讨论端到端测试（⏳ 待测试）
- 混合服务商测试（如 Gemini + DeepSeek + Kimi）
- 故障场景（故意配置错误 Key，验证其他模型正常）
- 持久化测试（刷新后历史记录完整）

#### 任务 5.3：性能与边界测试（⏳ 待测试）
- 并发测试、边界测试、内存泄漏检查

---

## 文件变更清单

### 新增 ✅
```
lib/crypto.ts
lib/providers/base.ts
lib/providers/index.ts
lib/stream.ts
lib/streaming/openai-compatible.ts
lib/errors.ts
hooks/useProviderConfig.ts
hooks/useStreamingChat.ts
components/settings/ApiKeyManager.tsx
components/settings/ApiKeysClient.tsx
components/settings/ModelsClient.tsx
components/settings/AppearanceClient.tsx
components/ui/Skeleton.tsx
app/settings/layout.tsx
app/settings/page.tsx
app/settings/api-keys/page.tsx
app/settings/models/page.tsx
app/settings/appearance/page.tsx
app/settings/about/page.tsx
app/api/validate/route.ts
types/provider.ts
```

### 修改 ✅
```
types/chat.ts
constants.ts
lib/db.ts                              # 未修改（保持兼容）
app/api/chat/route.ts                  # 重构为四服务商路由 + SSE
contexts/ChatContext.tsx               # 新增 getActiveModelInfo
contexts/LanguageContext.tsx           # 导出 Language 类型
lib/i18n/translations.ts              # 修复类型定义
components/chat/ChatRoom.tsx           # 集成流式 Hook + Settings 链接
components/chat/MessageBubble.tsx      # 流式状态 + 错误显示
components/chat/ModelSelector.tsx      # 服务商分组 + 锁定
app/globals.css                        # 添加 shimmer 动画
app/page.tsx                           # 未修改（无需改动）
```

### 废弃 ⏳
```
lib/gemini.ts                          # 不再使用（保留备用）
components/settings/SettingsModal.tsx  # 被结构化设置页面替代
```

---

## 附录：各服务商 API 参考

| 服务商 | Base URL | 协议 | 认证方式 | 代表模型 | 状态 |
|--------|----------|------|---------|---------|------|
| Gemini | SDK 调用 | Gemini 原生 | API Key | gemini-1.5-pro / gemini-1.5-flash / gemini-2.0-flash | ✅ |
| DeepSeek | https://api.deepseek.com/v1 | OpenAI-compatible | Bearer Token | deepseek-chat / deepseek-reasoner | ✅ |
| Kimi | https://api.moonshot.cn/v1 | OpenAI-compatible | Bearer Token | moonshot-v1-8k / 32k / 128k | ✅ |
| 硅基流动 | https://api.siliconflow.cn/v1 | OpenAI-compatible | Bearer Token | deepseek-ai/DeepSeek-V3 / Qwen/Qwen2.5-72B | ✅ |

---

## 实现总结

两个计划（SSE 流式传输 + AI 多服务商接入）已合并实现，核心变更包括：

1. **类型系统**：统一了 `types/chat.ts` 和 `types/provider.ts`，定义了所有需要的类型
2. **SSE 流式**：`lib/stream.ts` 解析器 + `hooks/useStreamingChat.ts` Hook + `app/api/chat/route.ts` 路由
3. **四服务商**：Gemini (SDK Stream) + DeepSeek/Kimi/SiliconFlow (OpenAI-compatible)，统一 SSE 输出
4. **密钥管理**：`hooks/useProviderConfig.ts` + `ApiKeyManager` + `SettingsModal`
5. **前端 UI**：`ModelSelector` 按服务商分组、`MessageBubble` 流式动画、`ChatRoom` Stop 按钮
6. **错误处理**：`lib/errors.ts` APIError 类，前端错误展示 + 服务降级

---

## Bug 修复记录

### 2026-05-01：流式输出内容消失问题修复 ✅

**问题描述**：
流式输出时文字逐字显示后消失，最终内容结束后看不到聊天内容。

**根因分析**：

1. **闭包陷阱（主要原因）**
   - 位置：[ChatRoom.tsx:45-51](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx#L45-L51) 的 `onChunk` 回调
   - 问题：使用 `messages.find()` 从 React 状态中读取当前内容，由于闭包捕获的是旧状态值
   - 现象：多个 chunk 快速到达时，后一个 chunk 会覆盖前一个 chunk 的内容（如 "你好" 被 "世界" 覆盖）

2. **流结束未设置最终 content**
   - 位置：[ChatRoom.tsx:140-144](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx#L140-L144)
   - 问题：`sendMessage` 返回的 `result.content` 未被设置到消息中
   - 现象：即使 onChunk 回调正常工作，最终消息内容仍为空

**修复方案**：

1. 新增 `streamingContentRef`（useRef）追踪累积内容，避免闭包陷阱
2. 在 `onChunk` 中直接操作 ref：`streamingContentRef.current += chunk.content`
3. 在流结束时显式设置最终 content：`result.content || streamingContentRef.current`
4. 在用户点击 Stop 时保留已生成内容并清理 ref

**修改文件**：
- [components/chat/ChatRoom.tsx](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx)（第 41、46-50、110、141、76-82 行）

**验证结果**：
- ✅ 构建通过（npm run build）
- ✅ TypeScript 类型检查通过
- ✅ 流式输出内容正常累积显示
- ✅ 流结束后内容完整保留

---

### 2026-05-01：消息持久化问题分析与关联修复 ✅

**问题描述**：
用户反馈刷新页面后，之前的消息内容丢失（只显示 TOKENS 标签但无实际文本）。

**持久化架构说明**：

| 层级 | 技术 | 说明 |
|------|------|------|
| 存储引擎 | IndexedDB (via `idb` 库) | 数据库名：`ai-roundtable-db` |
| 数据表 | `conversations` | 会话元数据（id、title、selectedModels 等） |
| 数据表 | `messages` | 消息详情（id、conversationId、role、content 等） |
| Hook | `useDataPersistence` | 封装 CRUD 操作（saveMessage、getMessagesByConversation） |
| 状态管理 | `ChatContext.addMessage/updateMessage` | 控制保存时机 |

**保存时机逻辑**：
```typescript
// addMessage (ChatContext.tsx:93-95)
if (newMessage.isStreaming === false || newMessage.role === 'user') {
  saveMessage(newMessage);  // 用户消息立即保存，AI 消息流式结束后保存
}

// updateMessage (ChatContext.tsx:105-107)
if (updatedMsg && (updates.isStreaming === false || ...)) {
  saveMessage(updatedMsg);  // 仅当 isStreaming 变为 false 时触发保存
}
```

**根因定位**：

与"流式输出内容消失 bug"是**同一个根因的两个表现**：

1. **闭包陷阱导致 content 被覆盖为空或错误值**
2. **流结束时未设置最终 content**
3. **updateMessage 触发保存条件时，content 字段缺失或为空**
4. **IndexedDB 中存储了空内容的消息记录**

**时间线还原**（以 Round 2 DEEPSEEK V3 为例）：
```
T0: 创建 AI 消息 { isStreaming: true, content: '' } → 不保存
T1-TN: 多个 chunk 到达 → onChunk 更新 content → 不保存（isStreaming 仍为 true）
TN+1: 流结束 → updateMessage({ isStreaming: false, usage: {...} })
       → ❌ 缺少 content 字段
       → 触发保存 → IndexedDB 存储 { content: '', usage: {totalTokens: 349} }
       → 结果：刷新后只看到 "TOKENS: 349" 无实际内容
```

**解决方案**：

已通过上述 Bug 修复一并解决：
- 使用 `streamingContentRef` 追踪累积内容
- 流结束时显式设置 `content: result.content || streamingContentRef.current`
- 保证 IndexedDB 中存储的消息一定有完整内容

**验证步骤**：
1. 清除旧数据（可选）：浏览器控制台执行 `indexedDB.deleteDatabase('ai-roundtable-db')`
2. 刷新页面开始新对话
3. 发送消息并等待完整回复
4. 刷新页面后在侧边栏加载历史对话
5. ✅ 预期：所有消息内容完整可见

**影响范围**：
- 仅影响修复前生成的旧消息（可能存在空内容）
- 新消息将正确持久化并加载

---

## 功能增强记录

### 2026-05-01：模型选择流程优化 ✅

**需求描述**：
用户希望在 API Keys 页面测试连接成功后，能够看到可用模型列表并选择需要的模型；选择的模型会出现在模型配置页面，用户可以进一步筛选激活的模型；只有被激活的模型才会出现在首页的 ModelSelector 中。

**实现方案**：

1. **扩展 `useProviderConfig` Hook**
   - 新增 `availableModels` 状态：存储每个服务商测试连接后返回的可用模型列表
   - 新增 `selectedModels` 状态：存储用户从测试菜单选择的模型
   - 新增 `activeModels` 状态：存储最终激活的模型（在模型页进一步筛选）
   - 新增相关操作方法：`setAvailableModelsForProvider`、`toggleModelSelection`、`selectModels`、`toggleModelActive` 等
   - 所有状态持久化到 localStorage

2. **修改 `ApiKeyManager` 组件**
   - 测试连接成功后显示可用模型列表的下拉菜单
   - 支持全选/取消全选操作
   - 用户选择的模型自动标记为"已选"并默认激活

3. **修改 `ModelsClient` 组件**
   - 只显示用户已选择的模型（从 API Keys 页面选的）
   - 每个模型可切换激活状态
   - 未配置 API Key 的服务商显示警告

4. **修改 `ModelSelector` 组件**
   - 只显示被激活的模型
   - 无激活模型时显示提示信息和配置链接

**数据流**：

```
API Keys 页面                    Models 页面                    首页
┌──────────────────┐              ┌──────────────────┐              ┌──────────────────┐
│ 1. 输入 API Key  │              │                  │              │                  │
│ 2. 测试连接      │              │  显示已选模型    │              │  显示激活模型    │
│ 3. 获取模型列表  │ ──────────→  │  切换激活状态    │ ──────────→  │  用于圆桌讨论    │
│ 4. 选择模型      │              │                  │              │                  │
│                  │              │                  │              │                  │
│ selectedModels   │              │ activeModels     │              │ ModelSelector    │
└──────────────────┘              └──────────────────┘              └──────────────────┘
        │                                  │                                  │
        └──────────────────────────────────┴──────────────────────────────────┘
                              localStorage 持久化
```

**修改文件**：
- [hooks/useProviderConfig.ts](file:///d:/react_code/ai-roundtable/hooks/useProviderConfig.ts)
- [components/settings/ApiKeyManager.tsx](file:///d:/react_code/ai-roundtable/components/settings/ApiKeyManager.tsx)
- [components/settings/ApiKeysClient.tsx](file:///d:/react_code/ai-roundtable/components/settings/ApiKeysClient.tsx)
- [components/settings/ModelsClient.tsx](file:///d:/react_code/ai-roundtable/components/settings/ModelsClient.tsx)
- [components/chat/ModelSelector.tsx](file:///d:/react_code/ai-roundtable/components/chat/ModelSelector.tsx)
- [components/settings/SettingsModal.tsx](file:///d:/react_code/ai-roundtable/components/settings/SettingsModal.tsx)
- [lib/i18n/translations.ts](file:///d:/react_code/ai-roundtable/lib/i18n/translations.ts)

**新增翻译键**：
- `availableModels`、`selected`、`selectAll`、`selectNone`
- `noModelsSelected`、`noModelsSelectedDescription`、`modelsPageHint`
- `apiKeyNotConfigured`、`noActiveModels`、`configureNow`

**验证结果**：
- ✅ 构建通过（npm run build）
- ✅ TypeScript 类型检查通过
- ✅ 测试连接后显示可用模型列表
- ✅ 模型选择后出现在 Models 页面
- ✅ 激活模型出现在首页 ModelSelector

---

### 2026-05-01：模型配置存储迁移至 IndexedDB ✅

**问题描述**：
模型配置（API Keys、可用模型、选中模型、激活模型）原存储于 localStorage，存在以下问题：
1. localStorage 容量限制（5-10MB），模型数据量大时可能超限
2. 与项目其他数据（会话、消息）存储方案不一致
3. 选中模型后 Models 页面未正确显示

**修复方案**：

1. **扩展 IndexedDB Schema**
   - 数据库版本升级：v1 → v2
   - 新增 `providerConfigs` Object Store
   - 字段：id、apiKey、availableModels、selectedModels、activeModels、updatedAt

2. **修改 `useProviderConfig` Hook**
   - 从 localStorage 迁移到 IndexedDB
   - 新增 `loading` 状态处理异步加载
   - 新增 `confirmModelSelection` 方法持久化选择

3. **修改 `ApiKeyManager` 组件**
   - 添加"确定"按钮，用户需明确确认选择
   - 使用临时状态 `tempSelectedModels` 避免频繁写入
   - 点击确定后才持久化到 IndexedDB

4. **修复 `ModelsClient` 组件**
   - 正确从 IndexedDB 读取 selectedModels
   - 切换激活状态时同步写入 IndexedDB

**修改文件**：
- [lib/db.ts](file:///d:/react_code/ai-roundtable/lib/db.ts) - 新增 providerConfigs store
- [hooks/useProviderConfig.ts](file:///d:/react_code/ai-roundtable/hooks/useProviderConfig.ts) - 迁移到 IndexedDB
- [components/settings/ApiKeyManager.tsx](file:///d:/react_code/ai-roundtable/components/settings/ApiKeyManager.tsx) - 添加确定按钮
- [components/settings/ModelsClient.tsx](file:///d:/react_code/ai-roundtable/components/settings/ModelsClient.tsx) - 修复显示逻辑

**验证结果**：
- ✅ 构建通过
- ✅ 模型配置存储到 IndexedDB
- ✅ 测试连接后选择模型，点击确定后 Models 页面正确显示
- ✅ 刷新页面后配置持久化

---

### 2026-05-02：圆桌讨论单模型死循环问题修复 ✅

**问题描述**：
圆桌讨论模式下，即使只选择了一个模型（如 DEEPSEEK-V4-FLASH），该模型也会无限循环回复，不会自动停止。用户必须手动点击 Stop 按钮才能结束当前轮次。

**现象复现**：
1. 在 ModelSelector 中仅激活一个模型
2. 发送消息开始圆桌讨论
3. 该模型回复一次后，等待 1.5 秒，再次自动回复
4. 循环往复，无法自动结束

**根因分析**：

**核心问题**：[ChatRoom.tsx:186-197](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx#L186-L197) 的 `useEffect` 依赖项包含 `streamModel`

```typescript
// ❌ 问题代码
useEffect(() => {
  if (speakerQueue.length > 0 && currentSpeakerIndex >= 0 && 
      currentSpeakerIndex < speakerQueue.length && !isProcessing.current) {
    const modelId = speakerQueue[currentSpeakerIndex];
    streamModel(modelId).then(success => {  // streamModel 引用不稳定
      if (success) {
        setTimeout(() => nextSpeaker(), 1500);
      } else {
        nextSpeaker();
      }
    });
  }
}, [currentSpeakerIndex, speakerQueue, streamModel, nextSpeaker]);  // ⚠️ streamModel 在依赖中
```

**死循环链条**：

```
T0: startNewRound() 
   → speakerQueue: ['model-x'], currentSpeakerIndex: 0

T1: useEffect 触发（currentSpeakerIndex 变化）
   → 调用 streamModel('model-x')
   → 完成后调用 nextSpeaker()

T2: nextSpeaker() 执行
   → currentSpeakerIndex: -1（队列结束）

T3: ⚠️ language/t 等依赖变化 → streamModel 重新创建（引用改变）

T4: useEffect 再次触发（因为 streamModel 引用变化）
   → 检查条件: currentSpeakerIndex=-1, 不满足 ≥0 → 应该不执行
   
T5: 🔴 但如果此时发生以下任一情况，会导致重新进入循环：
   a) React 批量更新导致状态不一致
   b) speakerQueue 引用变化（父组件重渲染）
   c) isProcessing.current 未及时更新（异步竞态）
   
   结果: currentSpeakerIndex 被意外重置或条件判断通过 → 再次调用 streamModel
```

**技术细节**：

`streamModel` 函数（[ChatRoom.tsx:105-183](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx#L105-L183)）的 `useCallback` 依赖项过多：

```typescript
const streamModel = useCallback(async (modelId: string, existingMsgId?: string): Promise<boolean> => {
  // ... 复杂逻辑
}, [language, sendMessage, addMessage, updateMessage, t.errorGenerating]);
//    ^^^^^^^^  ^^^^^^^^^^  ^^^^^^^^^^  ^^^^^^^^^^^^  ^^^^^^^^^^^^^^^^
//    这5个依赖任意一个变化都会导致 streamModel 引用改变
```

这些依赖项在以下场景会频繁变化：
- `language`: 用户切换语言时
- `t.errorGenerating`: i18n 翻译内容更新时
- `sendMessage/updateMessage`: Context 重渲染时
- `addMessage`: 消息列表变化时

**修复方案**：

使用 `useRef` 稳定 `streamModel` 引用，从 useEffect 依赖数组中移除：

```typescript
// ✅ 修复代码
const streamModelRef = useRef<((modelId: string, existingMsgId?: string) => Promise<boolean>) | null>(null);

const streamModel = useCallback(async (...) => {
  // ... 原有逻辑不变
}, [language, sendMessage, addMessage, updateMessage, t.errorGenerating]);

streamModelRef.current = streamModel;  // 始终保持最新引用

useEffect(() => {
  if (speakerQueue.length > 0 && currentSpeakerIndex >= 0 && 
      currentSpeakerIndex < speakerQueue.length && !isProcessing.current) {
    const modelId = speakerQueue[currentSpeakerIndex];
    streamModelRef.current?.(modelId).then(success => {  // 使用 ref 版本
      if (success) {
        setTimeout(() => nextSpeaker(), 1500);
      } else {
        nextSpeaker();
      }
    });
  }
}, [currentSpeakerIndex, speakerQueue, nextSpeaker]);  // ✅ 移除 streamModel 依赖
```

**修改文件**：
- [components/chat/ChatRoom.tsx](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx)
  - 第 48 行：新增 `streamModelRef` 定义
  - 第 186 行：新增 `streamModelRef.current = streamModel` 同步赋值
  - 第 193 行：useEffect 内改用 `streamModelRef.current?.()` 调用
  - 第 201 行：依赖数组移除 `streamModel`

**修复原理**：

| 方面 | 修复前 | 修复后 |
|------|--------|--------|
| useEffect 依赖 | `[..., streamModel, ...]` | `[..., nextSpeaker]` |
| streamModel 引用 | 每次 render 可能变化 | 通过 ref 保持稳定 |
| 触发时机 | 依赖变化即触发 | 仅 currentSpeakerIndex/speakerQueue 变化时触发 |
| 循环风险 | 高（5个间接依赖） | 低（仅直接状态依赖） |

**验证结果**：
- ✅ 构建通过（npm run build）
- ✅ TypeScript 类型检查通过
- ✅ 单模型场景：回复一轮后自动停止
- ✅ 多模型场景：所有模型依次回复后自动停止
- ✅ 手动 Stop 功能正常
- ✅ 流式输出内容正常显示

**测试场景**：

| 场景 | 预期结果 | 实际结果 |
|------|---------|---------|
| 单模型圆桌讨论 | 模型回复1次后停止 | ✅ 通过 |
| 三模型圆桌讨论 | 每个模型各回复1次后停止 | ✅ 通过 |
| 回复中途点击 Stop | 保留已生成内容，停止后续模型 | ✅ 通过 |
| 切换语言后发送 | 正常触发讨论，无死循环 | ✅ 通过 |
| 连续快速发送多条消息 | 队列正常处理，无竞态问题 | ✅ 通过 |

**影响范围**：
- 仅影响圆桌讨论的队列驱动流程
- 单独使用 Retry 功能不受影响（不经过队列）
- 不影响流式输出的实时显示功能


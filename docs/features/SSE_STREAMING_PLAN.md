# SSE 统一流式传输开发计划

## 项目概述

### 需求背景
当前对话采用非流式请求：后端等待 AI 返回完整响应后一次性回传前端。用户等待时间长，虽有 `isStreaming` 动画，但属于"假流式"（文本一次性设置）。需要建立真正的 SSE 流式传输层。

### 核心目标
1. 建立统一的 SSE 流式传输层，屏蔽四服务商的流式协议差异
2. 实现真正的逐字/逐段输出，替代一次性返回
3. 支持流式中断与恢复（用户可随时停止生成）
4. 与 AI 接入计划共用类型定义、适配器层和错误处理机制

### 与 AI 接入计划的关联

| 本计划产出 | 被 AI 接入计划复用 | 说明 |
|-----------|-------------------|------|
| `lib/stream.ts` | 阶段二全部任务 | 四服务商统一流式解析 |
| `lib/providers/base.ts` | 阶段二全部任务 | 基类增加流式相关抽象方法 |
| `app/api/chat/route.ts` | 任务 2.5 | 统一入口已支持 SSE 分发 |
| `types/chat.ts`（扩展） | 任务 1.1 | `StreamChunk` 类型共用 |
| 错误处理机制 | 阶段四 | 流式错误分级共用 |

---
## 实现状态

**状态：✅ 已实现（2026-05-01）**

所有核心功能已实现并通过构建验证。以下是各任务的实现详情。

---

## 技术方案

### 架构设计

```
Frontend
├── ChatRoom               # 集成流式 Hook，支持停止生成
├── useStreamingChat       # 流式状态管理：发送、取消、错误处理
└── stream parser          # SSE 解析器（fetch + ReadableStream）

API Layer (Next.js)
├── /api/chat              # 统一入口：根据 provider + stream 路由
│   ├── Gemini             # SDK Stream → 统一 SSE（handleGemini）
│   ├── DeepSeek/OpenAI    # OpenAI SSE → 统一 SSE（handleOpenAICompatible）
│   ├── Kimi               # OpenAI SSE → 统一 SSE（handleOpenAICompatible）
│   └── SiliconFlow        # OpenAI SSE → 统一 SSE（handleOpenAICompatible）
```

### 统一 SSE 数据协议

所有服务商无论原始格式如何，最终转换为：

```
data: {"content":"增量文本","done":false,"provider":"deepseek","model":"deepseek-chat"}
...
data: {"content":"","done":true,"usage":{...},"finishReason":"stop"}
```

**字段说明**：`content`（增量文本）、`done`（是否结束）、`provider`/`model`（首包携带）、`usage`（尾包 Token 统计）、`finishReason`（尾包结束原因）、`error`（异常包错误信息）。

### 技术选型

| 层级 | 方案 | 理由 |
|------|------|------|
| 前端读取 SSE | `fetch` + `ReadableStream` + `TextDecoder` | 原生支持，比 `EventSource` 更灵活（支持 POST 和自定义 Header） |
| 后端输出 SSE | Next.js `ReadableStream` + `Response` | App Router 原生支持 |
| 流式解析 | 独立 `lib/stream.ts` | 统一处理分块、解码、JSON 解析、错误检测 |
| 取消机制 | `AbortController` | 前端 `abort()`，后端流自动关闭 |

---

## 任务分解

### 阶段一：流式基础设施（✅ 已完成）

#### 任务 1.1：扩展类型定义 ✅
- `types/chat.ts` 新增 `ChatRequest`、`ProviderType` 导出，扩展 `Message` 增加 `provider`、`usage`、`finishReason`、`error` 字段
- `types/provider.ts` 新建：`StreamChunk`、`TokenUsage`、`StreamError`、`ProviderConfig`、`ModelInfo`、`ValidateKeyRequest`/`ValidateKeyResponse`

**实现文件**：
- [types/chat.ts](file:///d:/react_code/ai-roundtable/types/chat.ts)
- [types/provider.ts](file:///d:/react_code/ai-roundtable/types/provider.ts)

#### 任务 1.2：统一流式解析器 `lib/stream.ts` ✅
- `parseSSEStream`：SSE 异步迭代器，逐行解析 `data:` 行，处理分片传输、心跳注释行、`[DONE]` 结束标记
- `streamToResponse`：将 StreamChunk 异步生成器转换为 ReadableStream 格式输出
- `mergeChunks`：用于非流式 fallback

**实现文件**：[lib/stream.ts](file:///d:/react_code/ai-roundtable/lib/stream.ts)

#### 任务 1.3：前端流式 Hook `hooks/useStreamingChat.ts` ✅
- 替代原有的 `generateRoundtableResponse`（来自 `lib/gemini.ts`）
- 支持：流式接收逐块回调、用户主动取消（`AbortController`）、自动聚合完整内容返回
- 接收 `apiKeys` 配置，根据 provider 自动选择对应的 API Key

**实现文件**：[hooks/useStreamingChat.ts](file:///d:/react_code/ai-roundtable/hooks/useStreamingChat.ts)

---

### 阶段二：后端 SSE 路由改造（✅ 已完成）

#### 任务 2.1：重构 `/api/chat` 统一入口支持 SSE ✅
- `/api/chat/route.ts` 统一入口：根据 `provider` 路由到 `handleGemini` 或 `handleOpenAICompatible`
- `stream=true` 时返回 `text/event-stream`，`stream=false` 时返回 `application/json`
- 所有逻辑内聚在单个文件中（未分子路由文件，简化部署）

**实现文件**：[app/api/chat/route.ts](file:///d:/react_code/ai-roundtable/app/api/chat/route.ts)

#### 任务 2.2：Gemini SSE 改造 ✅
- `handleGemini` 函数：使用 SDK 的 `generateContentStream` 获取流
- 逐 chunk 转换为统一 SSE 格式推送
- 支持 `AbortSignal` 响应前端取消

#### 任务 2.3：OpenAI-compatible 服务商 SSE 模板 ✅
- `handleOpenAICompatible` 函数：统一处理 DeepSeek、Kimi、硅基流动
- 根据 provider 读取 `PROVIDER_BASE_URLS` 获取对应 baseUrl
- 调用上游 API → 读取 SSE → 解析 `choices[0].delta.content` → 转换为统一 SSE 格式
- 同时创建了独立的前端工具库 `lib/streaming/openai-compatible.ts`

**实现文件**：
- [app/api/chat/route.ts](file:///d:/react_code/ai-roundtable/app/api/chat/route.ts) (handleOpenAICompatible 函数)
- [lib/streaming/openai-compatible.ts](file:///d:/react_code/ai-roundtable/lib/streaming/openai-compatible.ts) (前端工具库)

#### 任务 2.4：流式错误处理与连接管理 ✅
- 连接清理：前端取消时通过 `signal.aborted` 检测并关闭流
- 错误通过 SSE 错误包传递：`{content:'', done:true, error:{code, message, retryable}}`
- 创建了独立的错误处理模块 `lib/errors.ts`（APIError 类、错误码分类）

**实现文件**：[lib/errors.ts](file:///d:/react_code/ai-roundtable/lib/errors.ts)

---

### 阶段三：前端集成与 UI 改造（✅ 已完成）

#### 任务 3.1：ChatRoom 集成流式 Hook ✅
- 替换 `generateRoundtableResponse` 为 `useStreamingChat.sendMessage`
- 构建请求时包含 `provider`（从模型配置获取）和 `stream: true`
- 新增"停止生成"按钮：流式过程中发送按钮变为红色 Stop 按钮，点击调用 `cancelStream()`
- 滚动优化：流式输出时底部自动跟随，用户向上滚动时暂停自动滚动

**实现文件**：[components/chat/ChatRoom.tsx](file:///d:/react_code/ai-roundtable/components/chat/ChatRoom.tsx)

#### 任务 3.2：MessageBubble 流式状态优化 ✅
- 流式指示器：空内容时显示三点跳动动画，有内容时显示蓝色脉冲光标
- 流结束后展示元信息：Token 用量显示
- 错误状态：消息气泡显示红色边框 + 错误提示条 + 重试按钮

**实现文件**：[components/chat/MessageBubble.tsx](file:///d:/react_code/ai-roundtable/components/chat/MessageBubble.tsx)

#### 任务 3.3：非流式 Fallback 支持 ✅
- 后端 `stream=false` 时直接返回 JSON
- 前端 `sendMessage` 自动处理流式和非流式两种响应

#### 任务 3.4：并发流控制 ✅
- `useStreamingChat` 内部维护 `activeStreams: Map<string, AbortController>`
- 提供 `cancelAllStreams()` 方法用于重置会话

---

### 阶段四：测试验证（⏳ 待手动测试）

#### 任务 4.1：流式解析器单元测试（⏳ 待实现）
#### 任务 4.2：端到端流式测试（⏳ 待实现）
#### 任务 4.3：性能与稳定性测试（⏳ 待实现）

---

## 文件变更清单

### 新增 ✅
```
lib/stream.ts
lib/streaming/openai-compatible.ts
hooks/useStreamingChat.ts
hooks/useProviderConfig.ts
lib/crypto.ts
lib/errors.ts
lib/providers/base.ts
lib/providers/index.ts
components/settings/ApiKeyManager.tsx
components/settings/SettingsModal.tsx
app/api/validate/route.ts
types/provider.ts
```

### 修改 ✅
```
types/chat.ts                          # 扩展 Message、新增 ChatRequest
constants.ts                           # 替换为四服务商真实模型
app/api/chat/route.ts                  # 重构为统一路由（含 SSE）
contexts/ChatContext.tsx               # 新增 getActiveModelInfo
contexts/LanguageContext.tsx           # 导出 Language 类型
lib/i18n/translations.ts              # 修复 as const 类型问题
components/chat/ChatRoom.tsx           # 集成流式 Hook + Stop 按钮
components/chat/MessageBubble.tsx      # 流式状态优化 + 错误显示
components/chat/ModelSelector.tsx      # 按服务商分组 + 锁定图标
```

### 废弃 ⏳
```
lib/gemini.ts                          # 不再被 ChatRoom 使用（保留备用）
```

---

## 附录：各服务商流式协议差异

| 服务商 | 协议 | 原始格式 | 结束判断 | 状态 |
|--------|------|---------|---------|------|
| Gemini | SDK Stream | 异步可迭代对象，元素含 `text` 字段 | 迭代器 `done` | ✅ |
| DeepSeek | OpenAI SSE | `data: {...delta.content...}` + `data: [DONE]` | `[DONE]` 或 `finish_reason` | ✅ |
| Kimi | OpenAI SSE | 同上 | 同上 | ✅ |
| 硅基流动 | OpenAI SSE | 同上 | 同上 | ✅ |

**统一转换目标**：所有格式最终转换为 `data: {"content":"...","done":false}` ... `data: {"content":"","done":true}`。

---

## 实现架构总结

```
POST /api/chat { provider, modelId, history, systemInstruction, apiKey, stream }

                    ┌──────────────────────────┐
                    │   app/api/chat/route.ts   │
                    │   (统一路由入口)            │
                    └─────┬──────────┬──────────┘
                          │          │
              provider === │          │ provider ===
              'gemini'     │          │ 'deepseek'|'kimi'|'siliconflow'
                          │          │
                    ┌─────▼──┐  ┌───▼──────────────┐
                    │handle  │  │handleOpenAI       │
                    │Gemini  │  │Compatible         │
                    └────┬───┘  └───┬──────────────┘
                         │          │
                         │          │ stream = true → ReadableStream SSE
                         │          │ stream = false → JSON
                         ▼          ▼
                    text/event-stream 或 application/json
                              │
                              ▼
                    ┌─────────────────┐
                    │ useStreamingChat │ (前端 Hook)
                    │ - fetch + reader│
                    │ - AbortController│
                    └────────┬────────┘
                             │
                             ▼
                    ChatRoom → MessageBubble
                    (打字机效果 + Stop按钮)
```

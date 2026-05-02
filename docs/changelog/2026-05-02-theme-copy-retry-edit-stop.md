# 功能更新：主题切换 / 复制按钮 / 重试与编辑 / 停止改进

> **日期**: 2026-05-02

---

## 1. 日夜主题切换

### 新增文件

| 文件 | 说明 |
|------|------|
| `contexts/ThemeContext.tsx` | 主题状态管理 Context，localStorage 持久化 + 系统偏好检测 |
| `components/layout/ThemeToggle.tsx` | Sun/Moon 切换按钮，带 motion 旋转缩放动画 |

### 修改文件

| 文件 | 改动 |
|------|------|
| `app/globals.css` | 定义 80+ CSS 变量覆盖背景/文字/边框/功能色/代码高亮，`:root.dark` 暗色变量（GitHub 暗色风格），全局 `transition 0.3s` |
| `app/layout.tsx` | 包裹 `<ThemeProvider>` |
| `components/chat/ChatRoom.tsx` | 头部插入 `<ThemeToggle>`，色值变量化 |
| `components/layout/Sidebar.tsx` | 色值变量化 |
| `components/layout/LanguageSwitcher.tsx` | 色值变量化 |
| `components/chat/AIMessage.tsx` | 文字色值变量化 |
| `components/chat/UserMessage.tsx` | 文字色值变量化 |
| `app/settings/layout.tsx` | 设置页面适配暗色 |
| `components/settings/AppearanceClient.tsx` | 设置页面适配暗色 |
| `components/ui/Skeleton.tsx` | Skeleton 背景变量化 |

### 设计决策

- 亮色主题色值沿用原有 GitHub-inspired 设计系统
- 暗色主题使用 GitHub 暗色风格（`#0d1117` 背景、`#e6edf3` 文字、`#30363d` 边框）
- CSS 变量方案避免了对 Tailwind v4 `dark:` variant 的依赖，兼容任意 CSS 上下文
- 首次加载检测 `prefers-color-scheme`

---

## 2. 复制按钮

### 新增文件

| 文件 | 说明 |
|------|------|
| `components/ui/CopyButton.tsx` | 通用复制组件，接收 `text` prop |

### 放置位置

- **AI 消息** — 头部模型名右侧（非 streaming、非空时显示）
- **用户消息** — 气泡下方，与 Edit 按钮同行

### 技术细节

- 优先 `navigator.clipboard.writeText()`，降级 `document.execCommand('copy')`
- 点击后显示 `✓ Copied` 状态，1.5s 后恢复

---

## 3. AI 消息重试

### 修改文件

| 文件 | 改动 |
|------|------|
| `components/chat/ChatRoom.tsx` | 提取 `streamModel()` 复用函数；新增 `handleRetry()`；新增重试模型选择弹窗 |
| `components/chat/AIMessage.tsx` | 非 streaming 已完成消息下方显示 Retry / "Retry as…" 按钮 |
| `components/chat/MessageBubble.tsx` | 透传 `onRetry` / `onRetryWithModel` prop |
| `contexts/ChatContext.tsx` | 新增 `changeMessageModel(id, modelId, provider)` 方法 |

### 数据一致性

- 重试时使用原消息 ID，`updateMessage` → `saveMessage`（`ON DUPLICATE KEY UPDATE`）覆盖同 ID 记录
- 重试中旧内容被排除在上下文历史之外
- 使用 `messagesRef` 避免闭包陈旧引用导致的竞争条件

### 重试时选择模型

- 点击 **Retry** 按钮：使用原模型重新生成
- 点击 **Retry as…** 按钮：弹出模型选择弹窗，可选择其他已激活的模型重新生成
- 选择其他模型后，消息会更新为新的 `modelId` 和 `provider`，然后执行重试
- 弹窗中当前模型会标记为"当前"，并支持使用当前模型直接重试

---

## 4. 用户消息编辑

### 修改文件

| 文件 | 改动 |
|------|------|
| `contexts/ChatContext.tsx` | 新增 `editUserMessage(id, content)` — 更新 state + 写 DB |
| `components/chat/UserMessage.tsx` | 新增编辑模式：点击 Edit → textarea → Save/Cancel |
| `components/chat/MessageBubble.tsx` | 透传 `onEdit` prop |

### 交互

- 点击 Edit，气泡切换为带蓝色边框的 textarea
- `Ctrl/Cmd + Enter` 保存，`Escape` 取消
- 保存后调用 `editUserMessage` 同步更新 DB

---

## 5. 停止按钮改进

### 修改文件

| 文件 | 改动 |
|------|------|
| `components/chat/ChatRoom.tsx` | `handleStop` 增加 `nextSpeaker()` 清空队列 |

### 行为变化

- 图标从 `Square` 改为 `SquareX`
- 点击后：取消当前流 → 保存已接收内容 → 清空剩余发言队列
- 避免停止后其他 AI 继续自动发言

---

## 涉及文件总览

```
新增:
  contexts/ThemeContext.tsx
  components/layout/ThemeToggle.tsx
  components/ui/CopyButton.tsx
  docs/changelog/2026-05-02-theme-copy-retry-edit-stop.md

修改:
  app/globals.css
  app/layout.tsx
  app/settings/layout.tsx
  contexts/ChatContext.tsx
  components/chat/ChatRoom.tsx
  components/chat/AIMessage.tsx
  components/chat/UserMessage.tsx
  components/chat/MessageBubble.tsx
  components/layout/Sidebar.tsx
  components/layout/LanguageSwitcher.tsx
  components/settings/AppearanceClient.tsx
  components/ui/Skeleton.tsx
  docs/changelog/2026-05-02-theme-copy-retry-edit-stop.md
```

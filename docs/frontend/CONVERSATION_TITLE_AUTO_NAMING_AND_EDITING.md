# 对话记录自动命名与编辑系统

> **版本**: 1.0 | **状态**: ✅ 已完成
>
> **相关文件**:
> - [lib/utils/text-truncation.ts](../../lib/utils/text-truncation.ts) - 核心工具函数
> - [contexts/ChatContext.tsx](../../contexts/ChatContext.tsx) - 状态管理
> - [components/layout/Sidebar.tsx](../../components/layout/Sidebar.tsx) - UI 组件

---

## 一、功能概述

### 需求背景

| 问题 | 影响 |
|------|------|
| **简单截断** | 使用 `slice(0, 30)` 硬截断，可能在英文单词中间断开 |
| **无编辑能力** | 用户无法修改自动生成的标题 |
| **无悬浮提示** | 截断后的标题无法查看完整内容 |
| **无输入验证** | 可能保存空标题或包含特殊字符 |

### 改进目标

✅ 智能自动命名 + 悬浮显示完整内容 + 内联编辑功能 + 输入验证机制 + 实时持久化

---

## 二、技术架构

### 整体架构

```
用户界面层 (Sidebar)
  └── ConversationItem 组件 (显示/编辑双模式)
          ↑ ↓
工具函数层 (text-truncation.ts)
  └── smartTruncate() → validateTitle()
          ↑ ↓
状态管理层 (ChatContext)
  └── updateConversationTitle() + startNewRound()
          ↓
数据持久化层 (MySQL)
```

### 数据流

**场景1: 新建对话**
```
用户发送消息 → ChatContext.startNewRound() → smartTruncate() 生成标题 → saveConversation() → Sidebar 显示
```

**场景2: 编辑标题**
```
点击 ✏️ → handleStartEdit() → 输入框聚焦+全选 → 用户修改 → handleSave() → validateTitle() → updateConversationTitle() → 持久化
```

---

## 三、核心实现

### 3.1 智能文本截断算法 ⭐

**文件**: [lib/utils/text-truncation.ts:22-56](../../lib/utils/text-truncation.ts#L22-L56)

**截断规则优先级**:
1. 中文文本 (>50% 中文字符) → 任意字符处截断
2. 英文文本 → 优先在标点符号处截断 (. , ! ? ; :)
3. 其次在空格处截断
4. 最后回退到硬截断

**示例对比**:

| 输入 | maxLength | slice(0,15) | smartTruncate |
|------|-----------|-------------|---------------|
| `"Hello World Example Title"` | 15 | `"Hello World Examp"` | `"Hello World..."` |
| `"AI, Machine Learning, Data"` | 20 | `"AI, Machine Learning,"` | `"AI, Machine Learning..."` |

### 3.2 标题验证函数 ⭐

**文件**: [lib/utils/text-truncation.ts:77-103](../../lib/utils/text-truncation.ts#L77-L103)

**验证规则**:
1. 非空检查 (trim 后)
2. 过滤 ASCII 控制字符 (`\x00-\x1F`, `\x7F`)
3. 限制最大长度 100 字符
4. 返回清理后的安全字符串

**返回值**: `{ valid: boolean, error?: string, sanitized?: string }`

### 3.3 ConversationItem 子组件

**文件**: [components/layout/Sidebar.tsx:21-174](../../components/layout/Sidebar.tsx#L21-L174)

**状态管理**: `isEditing` | `editValue` | `error` | `inputRef`

**核心方法**:
- `handleStartEdit()` - 进入编辑模式 (阻止事件冒泡 + 聚焦+全选)
- `handleSave()` - 验证输入 → 调用 onUpdateTitle → 退出编辑
- `handleCancel()` - 恢复原标题 → 退出编辑
- `handleKeyDown()` - Enter 保存 / Escape 取消

**快捷键支持**: Enter (保存) | Escape (取消)

### 3.4 ChatContext 集成

**新增方法**: [updateConversationTitle()](../../contexts/ChatContext.tsx#L272-L281)
- 幂等操作 + 自动持久化 + 时间戳更新 + 安全检查

**修改**: [startNewRound()](../../contexts/ChatContext.tsx#L211) 使用 `smartTruncate()` 替代 `slice(0,30)`

---

## 四、API 参考

### 4.1 smartTruncate()

```typescript
function smartTruncate(text: string, maxLength?: number = 30, suffix?: string = '...'): string
```

**参数**: text (必填) | maxLength (可选, 默认30) | suffix (可选, 默认'...')

**返回**: 截断后的文本字符串

### 4.2 validateTitle()

```typescript
function validateTitle(title: string): { valid: boolean; error?: string; sanitized?: string }
```

**返回值对象**:
- `valid`: 验证是否通过
- `error`: 仅当 valid=false 时存在
- `sanitized`: 仅当 valid=true 时存在 (清理后的安全字符串)

### 4.3 updateConversationTitle()

```typescript
updateConversationTitle: (conversationId: string, newTitle: string) => void
```

**副作用**: 查找对话 → 更新标题和时间戳 → 调用 saveConversation() → 触发重渲染

---

## 五、UI/UX 设计要点

### 视觉状态矩阵

| 状态 | 文本样式 | 光标 | 操作按钮 |
|------|---------|------|---------|
| **普通** | 黑色/深灰 | 默认 | 隐藏 |
| **悬停** | 同上 | pointer | 显示 |
| **当前选中** | 蓝色 | pointer | 显示 + 背景+阴影 |
| **截断+悬停** | 同上 | help (💡) | 显示 + title悬浮窗 |
| **编辑中** | 输入框样式 | text | ✓ ✕ 按钮 |
| **错误** | 红色文字 | text | ✓ ✕ + 红色边框 |

### 关键交互细节

- **动画时长**: 按钮淡入/淡出 200ms | 边框变化 150ms
- **响应式**: Sidebar 固定 w-72 (288px) | 标题区域 flex-1 min-w-0
- **输入框**: 最大长度 100 字符 (HTML attribute)

---

## 六、使用场景

### 当前应用

| 场景 | 触发方式 | 行为 |
|------|---------|------|
| 新建对话 | 发送第一条消息 | 自动提取消息前30字作为标题 |
| 查看长标题 | 鼠标悬停 | 显示完整未截断标题 |
| 修改标题 | 点击 ✏️ 图标 | 进入内联编辑模式 |
| 保存修改 | Enter / 点击 ✓ | 验证 + 持久化 + 更新UI |
| 取消编辑 | Escape / 点击 ✕ | 恢复原标题 |

### 未来扩展方向

- **批量重命名**: 循环调用 updateConversationTitle()
- **AI 自动摘要**: 调用 LLM 生成简洁标题后验证保存
- **多语言翻译**: 翻译 API + validateTitle() 清洗

---

## 七、注意事项

### ⚠️ 重要提醒

1. **不要过度截断**: 推荐长度 20-40 字符
2. **始终验证用户输入**: 先 validateTitle() 再保存
3. **事件冒泡处理**: 编辑按钮必须 `e.stopPropagation()`
4. **移动端适配**: 建议使用底部弹窗替代内联编辑

### ✅ 最佳实践

1. **统一截断策略**: 全项目使用 smartTruncate()
2. **防抖频繁编辑**: 可选 debounce 500ms
3. **国际化**: 错误消息需 i18n 处理

---

## 八、性能影响

| 操作 | 内存/CPU 影响 |
|------|--------------|
| 导入工具函数 | ~2KB |
| 每个 ConversationItem | ~200 bytes (4 state + 1 ref) |
| smartTruncate() | < 0.01ms |
| validateTitle() | < 0.005ms |

**结论**: 对性能无显著影响

---

## 九、可复用性总结

### 可直接复用的代码 ⭐⭐⭐

1. **smartTruncate()** - 零依赖、高性能、中英混合友好
   - 适用场景: 文件名截断、日志消息、通知标题等

2. **validateTitle()** - 安全过滤、灵活可扩展
   - 适用场景: 表单验证、API 参数清洗、文件命名等

### 设计模式参考 ⭐⭐

1. **ConversationItem 组件化模式** - 列表项独立状态管理
2. **内联编辑模式** - 就地编辑的标准实现模式

---

## 十、变更日志

| 版本 | 日期 | 变更内容 |
|------|------|---------|
| **v1.0** | 2026-05-02 | 实现 smartTruncate() + validateTitle() + ConversationItem 组件 + 内联编辑 + 悬浮提示 |

---

## 附录: 文件变更清单

### 新增文件
- `lib/utils/text-truncation.ts` (~110 行) - smartTruncate() + isChineseText() + validateTitle()

### 修改文件
- [contexts/ChatContext.tsx](../../contexts/ChatContext.tsx):
  - import smartTruncate
  - 接口定义新增 updateConversationTitle
  - startNewRound() 使用 smartTruncate 替代 slice
  - 新增 updateConversationTitle 实现 (第272-281行)

- [components/layout/Sidebar.tsx](../../components/layout/Sidebar.tsx):
  - 完全重构为 ConversationItem 子组件 (第21-174行)
  - 新增编辑/显示双模式渲染
  - 集成键盘快捷键和输入验证

### 未修改文件
- types/chat.ts | lib/db.ts | app/api/conversations/route.ts | app/globals.css

---

**最后更新**: 2026-05-02

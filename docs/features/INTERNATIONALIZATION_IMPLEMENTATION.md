# 国际化 (i18n) 实现方案

本文档描述 AI Roundtable 项目的中英文切换功能实现方案。

---

## 1. 功能概述

系统支持中英文双语切换，用户可以：
- 通过侧边栏底部的语言选择器切换界面语言
- 语言偏好会保存在本地存储，刷新页面后保持
- AI 专家的角色提示词会根据语言自动切换

---

## 2. 架构设计

### 2.1 核心组件

```
lib/i18n/
└── translations.ts          # 翻译字典定义

contexts/
├── LanguageContext.tsx      # 语言状态管理
└── ChatContext.tsx          # 聊天状态管理

components/layout/
├── LanguageSwitcher.tsx     # 语言切换组件
└── Sidebar.tsx              # 集成语言切换器

components/chat/
├── ChatRoom.tsx             # 使用翻译的主界面
└── ModelSelector.tsx        # 使用翻译的模型选择器

components/settings/
├── ApiKeyManager.tsx        # 使用翻译的密钥管理
├── ApiKeysClient.tsx        # 使用翻译的 API 密钥页面
├── ModelsClient.tsx         # 使用翻译的模型配置页面
└── AppearanceClient.tsx     # 使用翻译的外观设置页面

app/settings/
├── layout.tsx               # 使用翻译的设置导航
├── api-keys/page.tsx        # 使用翻译的 API 密钥页面
├── models/page.tsx          # 使用翻译的模型页面
├── appearance/page.tsx      # 使用翻译的外观页面
└── about/page.tsx           # 使用翻译的关于页面
```

### 2.2 数据流

```
用户操作 -> LanguageSwitcher -> LanguageContext -> 各组件重新渲染
                    |
                    v
              localStorage (持久化)
```

---

## 3. 实现细节

### 3.1 翻译字典 (translations.ts)

```typescript
export const translations = {
  en: { /* 英文翻译 */ },
  zh: { /* 中文翻译 */ }
};
```

**关键设计**：
- 使用 TypeScript 的 `as const` 确保类型安全
- 所有翻译键统一在字典中定义
- 新增文本需要同时添加中英文版本

### 3.2 语言上下文 (LanguageContext.tsx)

**功能**：
- 管理当前语言状态 (`en` | `zh`)
- 提供 `setLanguage()` 和 `toggleLanguage()` 方法
- 自动同步到 `localStorage` 和 HTML `lang` 属性
- 处理服务端渲染 (SSR) 的 hydration 问题

**使用方式**：
```typescript
const { t, language, setLanguage } = useLanguage();
// t.newDiscussion -> "New Discussion" 或 "新建讨论"
```

### 3.3 语言切换器 (LanguageSwitcher.tsx)

**位置**：侧边栏底部
**样式**：下拉选择框 + 地球图标
**交互**：选择后立即切换，无需刷新页面

---

## 4. 翻译覆盖范围

### 4.1 界面文本 (已覆盖)

| 区域 | 文本示例 |
|------|---------|
| 侧边栏 | New Discussion / 新建讨论 |
| 侧边栏 | Recent Discussions / 最近讨论 |
| 侧边栏 | Reset Session / 重置会话 |
| 头部 | Expert Roundtable / 专家圆桌会议 |
| 头部 | Active Session / 会话进行中 |
| 主内容 | Begin the Consultation / 开始咨询 |
| 输入框 | placeholder, send 按钮 |
| 模型选择 | Expert Panelists / 专家成员 |
| **设置导航** | **Settings / 设置** |
| **设置导航** | **API Keys / API 密钥** |
| **设置导航** | **Models / 模型** |
| **设置导航** | **Appearance / 外观** |
| **设置导航** | **About / 关于** |
| **设置-API** | **Security Notice / 安全提示** |
| **设置-API** | **Configured, Valid, Invalid / 已配置, 有效, 无效** |
| **设置-API** | **Save, Remove, Test Connection / 保存, 移除, 测试连接** |
| **设置-模型** | **Model Selection / 模型选择** |
| **设置-模型** | **Configure API key to enable / 配置 API 密钥以启用** |
| **设置-外观** | **Language, Font Size, Layout / 语言, 字体大小, 布局** |
| **设置-外观** | **Compact Mode / 紧凑模式** |
| **设置-关于** | **Version, Open Source / 版本, 开源** |

### 4.2 AI 提示词 (已覆盖)

系统提示词根据语言动态切换：
- **英文模式**：AI 用英文回复
- **中文模式**：AI 用中文回复

```typescript
const systemPrompt = language === 'zh' 
  ? `你是${model.name}，一位参与圆桌讨论的专家...`
  : `You are ${model.name}, a specialist participating...`;
```

---

## 5. 扩展指南

### 5.1 添加新翻译

1. 在 `translations.ts` 中添加键值对：
```typescript
export const translations = {
  en: {
    newKey: 'New Text',
    // ...
  },
  zh: {
    newKey: '新文本',
    // ...
  },
};
```

2. 在组件中使用：
```typescript
const { t } = useLanguage();
<span>{t.newKey}</span>
```

### 5.2 添加新语言

1. 在 `Language` 类型中添加语言代码
2. 在 `translations` 对象中添加翻译字典
3. 在 `LanguageSwitcher` 中添加选项

---

## 6. 注意事项

### 6.1 不是自动翻译

**重要**：本系统使用**预定义的翻译字典**，不是自动翻译服务。

- ✅ 所有翻译文本需手动添加到 `translations.ts`
- ❌ 不会自动翻译用户输入或 AI 回复内容
- ❌ 不会自动翻译动态生成的内容

### 6.2 动态内容处理

对于动态内容（如用户输入、AI 回复、错误信息），需要：
1. 预先定义可能的错误信息翻译
2. 或者使用第三方翻译 API（未集成）

### 6.3 新增文本的工作流程

```
1. 在组件中添加新功能/文本
2. 在 translations.ts 中添加英文版本
3. 在 translations.ts 中添加中文版本
4. 在组件中使用 t.newKey 替换硬编码文本
5. 测试两种语言下的显示效果
```

---

## 7. 技术栈

- **框架**：React + Next.js
- **状态管理**：React Context + Hooks
- **存储**：localStorage
- **类型**：TypeScript

---

## 8. 文件清单

| 文件路径 | 说明 |
|---------|------|
| `lib/i18n/translations.ts` | 翻译字典 |
| `contexts/LanguageContext.tsx` | 语言状态管理 |
| `components/layout/LanguageSwitcher.tsx` | 切换组件 |
| `app/layout.tsx` | 集成 Provider |
| `components/layout/Sidebar.tsx` | 使用翻译 |
| `components/chat/ChatRoom.tsx` | 使用翻译 + AI 提示词 |
| `components/chat/ModelSelector.tsx` | 使用翻译 |
| `components/settings/ApiKeyManager.tsx` | 使用翻译 |
| `components/settings/ApiKeysClient.tsx` | 使用翻译 |
| `components/settings/ModelsClient.tsx` | 使用翻译 |
| `components/settings/AppearanceClient.tsx` | 使用翻译 |
| `app/settings/layout.tsx` | 使用翻译 |
| `app/settings/api-keys/page.tsx` | 使用翻译 |
| `app/settings/models/page.tsx` | 使用翻译 |
| `app/settings/appearance/page.tsx` | 使用翻译 |
| `app/settings/about/page.tsx` | 使用翻译 |

---

*版本: 1.0.0*
*最后更新: 2026-05-01*

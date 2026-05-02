# AI Roundtable 设计系统

本文档定义 AI Roundtable 项目的视觉设计规范，用于保持界面一致性并方便后续复用。

---

## 1. 设计概述

**设计风格**: GitHub-inspired 专业简洁风格  
**核心特点**:
- 清爽的白色背景配合浅灰色层次
- 绿色强调色表示积极/成功状态
- 蓝色用于链接和交互高亮
- 圆角设计柔和现代

---

## 2. 色彩系统

### 2.1 主色调

| 颜色名称 | 色值 | 用途 |
|---------|------|------|
| **主背景灰** | `#f6f8fa` | 页面背景、侧边栏背景 |
| **纯白** | `#ffffff` | 卡片、输入框、内容区 |
| **主文字** | `#24292f` | 标题、正文 |
| **次要文字** | `#57606a` | 标签、描述、图标 |
| **弱化文字** | `#8c959f` | 占位符、禁用状态 |

### 2.2 边框色

| 颜色名称 | 色值 | 用途 |
|---------|------|------|
| **边框灰** | `#d0d7de` | 分割线、边框、输入框边框 |
| **边框浅** | `#afb8c1` | 代码块背景、弱化边框 |

### 2.3 功能色

| 颜色名称 | 色值 | 用途 |
|---------|------|------|
| **成功绿** | `#2da44e` | 主要按钮、在线状态指示 |
| **成功绿悬停** | `#2c974b` | 按钮悬停状态 |
| **链接蓝** | `#0969da` | 链接、选中状态、用户消息气泡 |

### 2.4 模型专属色

各 AI 模型有专属标识色，用于消息气泡左侧边框：
- GPT-4o: `#10a37f` (OpenAI 绿)
- Claude 3.5: `#d97757` (Anthropic 橙)
- Gemini 1.5: `#4285f4` (Google 蓝)

---

## 3. 字体系统

### 3.1 字体族

```css
--font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
--font-mono: var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, monospace;
```

### 3.2 字号规范

| 级别 | 大小 | 字重 | 用途 |
|-----|------|-----|------|
| **页面标题** | `text-2xl` (24px) | `font-bold` (700) | 空状态标题 |
| **区域标题** | `text-sm` (14px) | `font-semibold` (600) | 头部标题 |
| **正文** | `text-[14px]` | `font-normal` (400) | 消息内容 |
| **小标签** | `text-xs` (12px) | `font-medium` (500) | 按钮文字、标签 |
| **微标签** | `text-[11px]` | `font-bold` (700) | 分类标题、徽章 |
| **时间戳** | `text-[10px]` | `font-mono` | 消息时间 |

### 3.3 文字样式

```css
/* 大写标签 */
uppercase tracking-wider    /* 分类标题 */
uppercase tracking-widest   /* Round 标识 */

/* 截断 */
truncate                    /* 长文本截断 */

/* 斜体 */
italic                      /* 空状态提示 */
```

---

## 4. 间距系统

### 4.1 布局间距

| 场景 | 值 | 用途 |
|-----|---|------|
| **侧边栏宽度** | `w-72` (288px) | 左侧导航栏 |
| **头部高度** | `h-14` (56px) | 顶部导航栏 |
| **页面内边距** | `p-6` (24px) | 内容区内边距 |
| **卡片内边距** | `p-4` (16px) | 按钮、小卡片 |
| **紧凑间距** | `px-3 py-2` (12px/8px) | 列表项 |

### 4.2 组件间距

```css
/* 按钮 */
px-4 py-2          /* 标准按钮 */
px-3 py-1.5        /* 小按钮 */
px-3 py-1          /* 迷你按钮 */

/* 输入框 */
px-4 py-3 pb-12    /* 带底部空间的文本域 */

/* 列表 */
space-y-1          /* 列表项间距 */
gap-2              /* 弹性布局间距 */
```

---

## 5. 组件规范

### 5.1 按钮样式

#### 主要按钮 (绿色)
```tsx
className="px-4 py-2 bg-[#2da44e] text-white rounded-md 
           hover:bg-[#2c974b] transition-all text-sm font-medium shadow-sm"
```

#### 次要按钮 (白色边框)
```tsx
className="px-3 py-1 text-xs font-semibold text-[#57606a] 
           hover:text-[#24292f] border border-[#d0d7de] rounded-md 
           bg-white hover:bg-[#f6f8fa] transition-all"
```

#### 危险按钮
```tsx
className="opacity-0 group-hover:opacity-100 p-1 
           hover:text-red-600 transition-opacity"
```

### 5.2 卡片/列表项

#### 选中状态
```tsx
className="bg-white border-[#d0d7de] shadow-sm text-[#0969da]"
```

#### 默认状态
```tsx
className="hover:bg-[#ebf0f4] text-[#24292f] border-transparent"
```

#### 通用结构
```tsx
className="group flex items-center justify-between px-3 py-2 
           rounded-md cursor-pointer transition-all border"
```

### 5.3 输入框

#### 文本域
```tsx
className="w-full px-4 py-3 pb-12 text-[14px] min-h-[100px] max-h-[250px] 
           resize-none focus:outline-none"
```

#### 容器 (带焦点效果)
```tsx
className="relative bg-white border border-[#d0d7de] rounded-md shadow-sm 
           overflow-hidden focus-within:ring-2 focus-within:ring-[#0969da]/20 
           focus-within:border-[#0969da] transition-all"
```

### 5.4 消息气泡

#### 用户消息 (蓝色)
```tsx
className="bg-[#0969da] text-white rounded-2xl rounded-tr-sm 
           border border-[#0969da] px-5 py-3 shadow-sm"
```

#### AI 消息 (白色带彩色边框)
```tsx
className="bg-white text-[#24292f] rounded-2xl rounded-tl-sm 
           border border-[#d0d7de] px-5 py-3 shadow-sm"
style={{ borderLeftColor: model.color, borderLeftWidth: '3px' }}
```

### 5.5 标签/徽章

#### 状态徽章
```tsx
className="flex items-center gap-1.5 px-2 py-0.5 bg-[#f6f8fa] 
           border border-[#d0d7de] rounded-full"
```

#### 分类标题
```tsx
className="px-3 py-2 text-[11px] font-bold text-[#57606a] 
           uppercase tracking-wider flex items-center gap-2"
```

### 5.6 模型选择标签

#### 激活状态
```tsx
className="flex items-center gap-2 px-3 py-1.5 rounded-full border 
           bg-white shadow-sm text-sm font-medium"
style={{ borderColor: model.color, color: model.color }}
```

#### 未激活状态
```tsx
className="flex items-center gap-2 px-3 py-1.5 rounded-full border 
           bg-transparent text-gray-500 border-dashed border-gray-300 
           hover:bg-gray-50 text-sm font-medium"
```

---

## 6. 布局模式

### 6.1 整体布局

```
┌─────────────────────────────────────────┐
│  Sidebar (w-72)    │  Main Content      │
│  bg-[#f6f8fa]      │  flex-1            │
│                    │                    │
│  ┌──────────────┐  │  ┌──────────────┐  │
│  │ New Discuss  │  │  │ Header       │  │
│  └──────────────┘  │  │ h-14         │  │
│                    │  └──────────────┘  │
│  Recent            │  ┌──────────────┐  │
│  - Item 1          │  │              │  │
│  - Item 2          │  │   Content    │  │
│                    │  │   Area       │  │
│  ────────────────  │  │              │  │
│  Language          │  └──────────────┘  │
│  Reset             │  ┌──────────────┐  │
│                    │  │ Input Area   │  │
└────────────────────┘  └──────────────┘  │
└─────────────────────────────────────────┘
```

### 6.2 Flex 布局常用模式

```css
/* 水平布局 */
flex items-center justify-between    /* 头部 */
flex items-center gap-2              /* 按钮组 */

/* 垂直布局 */
flex flex-col h-full overflow-hidden /* 侧边栏 */
flex flex-col min-w-0                /* 主内容区 */

/* 滚动区域 */
flex-1 overflow-y-auto               /* 可滚动内容区 */
```

---

## 7. 动效规范

### 7.1 过渡效果

```css
transition-all          /* 通用过渡 */
transition-colors       /* 颜色变化 */
transition-opacity      /* 透明度变化 */
```

### 7.2 动画组件 (Framer Motion)

#### 消息入场动画
```tsx
<motion.div
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
>
```

#### 悬停效果
```css
group-hover:opacity-100     /* 父元素悬停时显示 */
hover:bg-[#ebf0f4]          /* 悬停背景色 */
hover:text-[#24292f]        /* 悬停文字色 */
```

### 7.3 其他动画

```css
animate-pulse               /* 闪烁效果（输入光标） */
scroll-smooth               /* 平滑滚动 */
```

---

## 8. 图标规范

使用 **Lucide React** 图标库：

| 图标 | 用途 | 尺寸 |
|-----|------|------|
| `Plus` | 新建 | 16px |
| `Send` | 发送 | 14px |
| `MessageSquare` | 讨论 | 14px |
| `Trash2` | 删除 | 12px |
| `History` | 历史 | 12px |
| `Play` | 开始 | 24px |
| `Globe` | 语言 | 14px |
| `Check` | 选中 | 14px |

---

## 9. 代码复用示例

### 9.1 新建页面模板

```tsx
export default function NewPage() {
  return (
    <div className="flex h-screen bg-[#f6f8fa] overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 border-b border-[#d0d7de] bg-white 
                          flex items-center justify-between px-6">
          <h1 className="font-semibold text-[#24292f]">页面标题</h1>
        </header>
        
        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 bg-white">
          {/* 内容 */}
        </main>
      </div>
    </div>
  );
}
```

### 9.2 新组件模板

```tsx
"use client";
import React from 'react';
import { cn } from '@/lib/utils';

interface Props {
  className?: string;
}

export const NewComponent: React.FC<Props> = ({ className }) => {
  return (
    <div className={cn("bg-white rounded-md border border-[#d0d7de]", className)}>
      {/* 内容 */}
    </div>
  );
};
```

---

## 10. 文件清单

| 文件 | 说明 |
|-----|------|
| `app/globals.css` | 全局样式、Tailwind 配置 |
| `lib/utils.ts` | `cn()` 工具函数 |
| `components/ui/` (可选) | 可复用的基础组件 |

---

*版本: 1.0.0*
*最后更新: 2026-05-01*

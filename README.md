# AI Roundtable - 多模型圆桌讨论平台

一个支持多 AI 服务商（Gemini、DeepSeek、Kimi、SiliconFlow）的圆桌讨论平台，让不同 AI 模型围绕同一话题展开深度对话。

## 核心功能

- **多服务商接入**：支持 Gemini、DeepSeek、Kimi（Moonshot）、硅基流动（SiliconFlow）四大 AI 服务商
- **流式输出**：SSE 实时流式传输，逐字显示 AI 回复
- **圆桌讨论**：选择多个 AI 模型，让它们依次发言、互相补充、提出质疑
- **密钥管理**：前端安全存储各服务商 API Key，支持连接测试
- **GitHub 风格渲染**：Markdown 代码高亮、表格、列表等采用 GitHub 视觉规范
- **AI 身份区分**：四大服务商采用差异化颜色标识（绿/蓝/紫/橙）

## 技术栈

- **框架**：Next.js 16 + React 19 + TypeScript
- **样式**：Tailwind CSS 4 + GitHub Markdown CSS
- **状态管理**：React Context
- **代码高亮**：highlight.js + rehype-highlight
- **动画**：motion (Framer Motion)
- **图标**：Lucide React

## 快速开始

### 环境要求
- Node.js 18+

### 安装依赖
```bash
npm install
```

### 配置环境变量
创建 `.env.local` 文件（可选，前端也可直接配置 API Key）：
```env
# 可选：服务端默认密钥
GEMINI_API_KEY=your_gemini_api_key
```

### 启动开发服务器
```bash
npm run dev
```

访问 http://localhost:3000

### 构建生产版本
```bash
npm run build
npm start
```

## 使用指南

1. **配置 API 密钥**：进入 Settings → API Keys，配置各服务商的 API Key
2. **选择模型**：点击输入框上方的"添加圆桌嘉宾"，选择要参与的 AI 模型
3. **发起讨论**：输入问题，按 Enter 发送
4. **观看圆桌**：各 AI 模型将依次发言，展开深度讨论

## 项目结构

```
app/
  ├── api/
  │   ├── chat/route.ts          # 统一对话接口（SSE 流式）
  │   └── validate/route.ts      # 密钥校验接口
  ├── settings/                  # 设置页面（API Keys、Models、Appearance、About）
  ├── globals.css                # 全局样式 + GitHub Markdown 主题
  └── page.tsx                   # 首页入口
components/
  ├── chat/
  │   ├── ChatRoom.tsx           # 聊天主界面
  │   ├── MessageBubble.tsx      # 消息分发组件
  │   ├── UserMessage.tsx        # 用户消息（灰蓝色气泡）
  │   ├── AIMessage.tsx          # AI 消息（无框文本流）
  │   ├── MarkdownRenderer.tsx   # GitHub 风格 Markdown 渲染
  │   └── ModelSelector.tsx      # 模型选择器
  ├── settings/
  │   ├── ApiKeyManager.tsx      # API 密钥管理
  │   └── ...
  └── layout/
      ├── Sidebar.tsx            # 侧边栏
      └── LanguageSwitcher.tsx   # 语言切换
contexts/
  ├── ChatContext.tsx            # 聊天状态管理
  └── LanguageContext.tsx        # 国际化
hooks/
  ├── useStreamingChat.ts        # 流式对话 Hook
  ├── useProviderConfig.ts       # 服务商配置 Hook
  └── useDataPersistence.ts     # 数据持久化
lib/
  ├── providers/                 # 服务商适配器
  ├── streaming/                 # SSE 流式解析
  ├── errors.ts                  # 错误处理
  └── crypto.ts                  # 加密工具（备用）
types/
  ├── chat.ts                    # 聊天相关类型
  └── provider.ts                # 服务商相关类型
constants.ts                     # 模型配置 + 配色方案
```

## 配色方案

### 用户消息
- 背景：`#e8edf2`（灰蓝色 Surface）
- 文字：`#1f2328`（近黑 On-Surface）
- 对比度：14.2:1（远超 WCAG AAA 标准）

### AI 服务商颜色
| 服务商 | 主色 | 说明 |
|--------|------|------|
| Gemini | `#15803d` | 品牌绿 |
| DeepSeek | `#0369a1` | 科技蓝 |
| Kimi | `#7c3aed` | 创新紫 |
| SiliconFlow | `#c2410c` | 活力橙 |

## 支持的模型

### Google Gemini
- Gemini 1.5 Pro
- Gemini 1.5 Flash
- Gemini 2.0 Flash

### DeepSeek
- DeepSeek Chat
- DeepSeek Reasoner

### Kimi (Moonshot)
- Moonshot v1 8K
- Moonshot v1 32K
- Moonshot v1 128K

### SiliconFlow
- DeepSeek V3
- Qwen 2.5 72B

## 开发计划

### 已实现
- [x] 四服务商 API 接入
- [x] SSE 流式传输
- [x] 前端密钥管理（localStorage）
- [x] 模型选择器（按服务商分组）
- [x] 结构化设置页面
- [x] 错误处理与服务降级
- [x] GitHub 风格 Markdown 渲染
- [x] AI 身份颜色区分
- [x] 灰蓝色用户消息气泡

### 待实现
- [ ] 对话历史持久化（IndexedDB）
- [ ] 深色模式支持
- [ ] 导出对话为 Markdown/PDF
- [ ] 模型性能对比统计

## 开源协议

MIT License

## 致谢

为 AI 爱好者打造

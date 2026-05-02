# 性能与体验优化方案 (Performance & Experience Optimization Plan)

本文档旨在规划 AI Roundtable 项目中的丝滑跳转、骨架屏加载、资源懒加载等技术实现方案，以提升用户交互体验与系统加载性能。

---

## 1. 丝滑跳转流程与状态管理 (Smooth Navigation & State Management)

### 1.1 页面跳转流程图
```mermaid
graph TD
    A[用户点击链接/路由] --> B{路由守卫检查}
    B -- 未授权 --> C[重定向至登录]
    B -- 已授权 --> D[开启全局进度条/加载动画]
    D --> E[异步组件加载 & 数据预加载]
    E --> F[触发页面退出动画]
    F --> G[DOM 切换 & 路由更新]
    G --> H[触发新页面进入动画]
    H --> I[关闭进度条 & 页面就绪]
```

### 1.2 状态管理策略
*   **路由守卫 (Route Guards)**: 
    *   在 `middleware.ts` 中处理身份验证与基础权限。
    *   在页面级组件中使用 `useEffect` 配合 `next/navigation` 处理业务逻辑跳转。
*   **过渡动画 (Transition Animations)**:
    *   使用 `framer-motion` 的 `AnimatePresence` 实现页面切换动画。
    *   **退出动画**: `opacity: 0, x: -20` (持续 200ms)。
    *   **进入动画**: `opacity: 1, x: 0` (持续 300ms, 缓动函数 `[0.23, 1, 0.32, 1]`)。
*   **数据预加载时机**:
    *   利用 Next.js 的 `<Link prefetch>` 默认行为。
    *   在鼠标悬停（Hover）导航项时，主动触发相关 API 数据的预拉取（Prefetching）。

---

## 2. 骨架屏组件规范 (Skeleton Screen Specification)

### 2.1 占位结构定义
| 模块 | 占位结构描述 | 灰块比例 |
| :--- | :--- | :--- |
| **侧边栏 (Sidebar)** | 1个顶部按钮块 + 5个列表条目块（左侧小方块 + 右侧长条） | 85% 宽度 |
| **消息气泡 (Message)** | 圆形头像 + 2-3行圆角矩形文本块 | 40% - 70% 随机宽度 |
| **模型选择器** | 3个椭圆形胶囊块 | 固定宽度 120px |
| **设置页面 (Settings)** | 侧边栏导航项 + 内容区卡片 | 85% 宽度 |

### 2.2 视觉与动效
*   **颜色**: 基础色 `#f6f8fa`，高亮色 `linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)`。
*   **渐显动画**: `animate-pulse` 或自定义 `shimmer` 扫光动画，时长 `1.5s` 循环。
*   **切换临界条件**:
    *   数据请求耗时 > 200ms 时展示骨架屏。
    *   数据返回后，保持骨架屏至少展示 300ms（避免视觉闪烁）。
    *   真实数据加载完成后，通过 `opacity` 渐变（持续 200ms）平滑切换至真实内容。

---

## 3. 资源懒加载优先级矩阵 (Lazy Loading Priority Matrix)

### 3.1 页面维度分片策略
| 优先级 | 资源类型 | 分片/加载策略 | 调度方式 |
| :--- | :--- | :--- | :--- |
| **P0 (极高)** | 核心 Runtime / 关键 CSS | 首屏内联 + 同步加载 | 立即执行 |
| **P1 (高)** | 首页组件 / ChatRoom 基础逻辑 | Next.js 动态导入 (`next/dynamic`) | 路由命中后加载 |
| **P2 (中)** | Markdown 渲染库 / 语法高亮库 | 分包分片 | `requestIdleCallback` (网络空闲调度) |
| **P3 (低)** | 历史记录旧数据 / 设置页面面板 | 交互后加载 / 动态导入 | 用户点击触发 / `next/dynamic` |

### 3.2 懒加载调度参数
*   **IntersectionObserver 阈值**:
    *   图片加载: `rootMargin: '200px 0px'` (提前 200px 开始加载)。
    *   长列表条目: `threshold: 0.1`。
*   **网络空闲调度**:
    *   非关键脚本（如分析插件）使用 `next/script` 的 `strategy="lazyOnload"`。
*   **降级方案 (Fallback)**:
    *   网络环境极差时，图片显示 `placeholder="blur"` 或 Base64 缩略图。
    *   脚本加载失败时，提供手动重试机制或基础功能降级。

---

## 4. 实施路线图
1.  **Phase 1**: 集成 `framer-motion` 页面过渡逻辑与 `nprogress` 进度条。
2.  **Phase 2**: 开发 `Skeleton` 通用基础组件并应用至 `Sidebar`、`ChatRoom` 和 **Settings 页面**。
3.  **Phase 3**: 优化 `next/dynamic` 导入策略，审查 Bundle Size，配置 `IntersectionObserver` 图片优化。
    *   **Settings 页面动态导入**: `ApiKeysClient`、`ModelsClient`、`AppearanceClient` 使用 `next/dynamic` 懒加载，减少首屏 Bundle。
    *   **Link Prefetch**: 设置页面导航使用 `<Link prefetch>` 预加载相邻路由。

---
*版本: 1.0.0*
*最后更新: 2026-05-01*

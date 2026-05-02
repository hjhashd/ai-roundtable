# AI 导航与文档管理规则 (AI Navigation & Documentation Rules)

本文档是 AI 助手的"核心路由表"与"文档宪法"。当 AI 面对模糊的任务或需要查找特定领域的资源时，**必须**优先查阅此表。

> **核心理念**: 文档即代码 (Docs as Code)。所有的架构决策、API 设计、组件规范必须先落文档，再写代码。

---

## 1. 领域映射表 (Domain Mapping)

AI 在执行任务前，应首先判断任务属性，然后进入相应的"工作区"。

| 任务上下文 (Context) | 代码工作区 (Codebase) | 文档区 (Docs) | 典型任务示例 |
| :--- | :--- | :--- | :--- |
| **前端 (Frontend)** | `d:/coherence_code/remall/` | `docs/frontend/` | Vue组件开发, Tailwind样式, Pinia状态, 路由配置 |
| **后端 (Backend)** | `d:/coherence_code/remall_spring/` | `docs/backend/` | SpringBoot接口, Java实体类, Maven依赖, 业务逻辑, 部署运维 |
| **项目 (Project)** | `d:/coherence_code/` | `docs/project/` | 周报, 获取进度, 论文写作, 项目计划与总结 |
| **系统 (System)** | `d:/coherence_code/` | `docs/system/` | Git提交规范, AI导航规则, 文档管理规则 |

---

## 2. 目录结构规范 (Directory Structure)

```
docs/
├── frontend/                          # 前端域
│   ├── ARCHITECTURE.md               # 前端架构
│   ├── DESIGN_SYSTEM.md              # UI设计规范
│   ├── DEV_GUIDELINES.md             # 前端开发指南
│   └── components/                   # 📁 子文件夹：组件文档 (可选)
│
├── backend/                           # 后端域
│   ├── ARCHITECTURE.md               # 后端架构 (待创建)
│   ├── API_SPECIFICATION.md          # API接口规范 (待创建)
│   ├── DATABASE_SCHEMA.md            # 数据库设计 (待创建)
│   └── deployment/                   # 📁 子文件夹：部署运维
│       ├── REFERENCE_LINUX_WORKFLOW.md
│       └── WINDOWS_WORKFLOW.md
│
├── project/                           # 项目域 (个人与进度管理)
│   └── WEEKLY_DETAILS_10_14.md       # 周报示例
│
└── system/                            # 系统域 (全局规则)
    ├── AI_NAVIGATION_RULES.md        # 本文档
    └── DOCUMENTATION_MANAGEMENT_RULE.md
```

---

## 3. 寻址决策树 (Decision Tree)

当 AI 接收到用户指令时，请按以下逻辑流进行"寻址"：

### Step 1: 判定任务属性
*   **指令**: "帮我改一下用户登录页面的样式" -> **前端**
*   **指令**: "给用户表加个字段" -> **后端/数据库**
*   **指令**: "项目怎么部署？" -> **后端/deployment**
*   **指令**: "帮我写本周的周报" -> **项目/project**

### Step 2: 查找规范 (Rule Lookup)
*   **如果是前端任务**:
    1.  先看 `docs/frontend/DESIGN_SYSTEM.md` (UI设计规范)。
    2.  再看 `docs/frontend/DEV_GUIDELINES.md` (开发指南)。
    3.  再看 `docs/frontend/ARCHITECTURE.md` (架构说明)。
*   **如果是后端任务**:
    1.  先看 `docs/backend/API_SPECIFICATION.md` (接口规范)。
    2.  再看 `docs/backend/deployment/` (部署流程)。

### Step 3: 定位代码 (Code Location)
*   **严禁**在前端任务中修改 `remall_spring` 下的文件。
*   **严禁**在后端任务中修改 `remall` 下的文件（除非是全栈联调）。
*   **严禁**混淆配置文件：
    *   前端配置 -> `remall/vite.config.ts`, `remall/.env`
    *   后端配置 -> `remall_spring/src/main/resources/application.yml`

---

## 4. AI 协作工作流 (AI Collaboration Workflow)

### 场景 A: 新增功能设计
> "我要开发一个'二手商品估价'功能。请先在 `docs/backend/` 下创建 `PRICING_SERVICE_DESIGN.md`，并在 `docs/frontend/` 下创建 `PRICING_UI_FLOW.md`，帮我规划一下前后端逻辑。"

### 场景 B: 更新现有文档
> "我刚刚修改了 User 表结构，加了 AI 画像字段。请同步更新 `docs/backend/DATABASE_SCHEMA.md`。"

### 场景 C: 查询规范
> "我要写一个新的 Vue 组件，请读取 `docs/frontend/DESIGN_SYSTEM.md`，告诉我现在的设计规范。"

---

## 5. 维护责任 (Responsibilities)

1.  **AI (Assistant)**:
    *   每次修改代码逻辑后，**必须**主动检查是否需要更新对应的文档。
    *   严禁创建"孤儿文档"（即不属于任何分类的文档）。
    *   新文档必须放入正确的子目录。

2.  **开发者 (User)**:
    *   Review AI 生成的文档，确保业务逻辑准确。
    *   在 Pull Request 中包含文档变更。

---

## 6. 常见"迷路"场景修正

*   **场景**: AI 试图在 `docs/` 根目录下找后端接口文档。
    *   **修正**: 错误。接口文档必须在 `docs/backend/`。
*   **场景**: AI 试图用 Java 的规范去检查 Vue 代码。
    *   **修正**: 错误。Vue 代码只受 `docs/frontend/` 下的规范约束。
*   **场景**: AI 不知道数据库 SQL 文件哪里找。
    *   **修正**: 数据库是共享资源，SQL 文件在 `docs/backend/sql/` 目录下（如 `mall_db_optimized.sql`），文档在 `docs/backend/DATABASE_SCHEMA.md`。

---
*版本: 2.0.0*
*最后更新: 2026-02-18*

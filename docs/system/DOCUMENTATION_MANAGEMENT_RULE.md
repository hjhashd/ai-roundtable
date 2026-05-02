# 文档管理规则 (Documentation Management Rules)

本文档定义了本项目的文档管理规范，AI 助手在执行任何文档相关操作时必须严格遵守此规则。

---

## 1. 目录结构规范 (Directory Structure)

```
docs/
├── frontend/                          # 前端域
│   ├── ARCHITECTURE.md               # 前端架构
│   ├── DESIGN_SYSTEM.md              # UI设计规范
│   ├── DEV_GUIDELINES.md             # 前端开发指南
│   └── components/                   # 📁 子文件夹：组件文档 (可选)
│
├── backend/                           # 后端域
│   ├── BACKEND_DEVELOPMENT_GUIDELINES.md # 后端架构与开发指南
│   ├── DATABASE_SCHEMA.md            # 数据库设计
│   └── deployment/                   # 📁 子文件夹：部署运维
│
├── features/                          # 功能域 (具体业务模块方案)
│   ├── ADMIN_DASHBOARD_PLAN.md       # 管理后台规划
│   └── ...                           # 其他功能实现方案
│
├── project/                           # 项目管理域 (报告与计划)
│   ├── WEEKLY_DETAILS_10_14.md       # 周报详情
│   └── THESIS_PLAN.md                # 论文计划
│
└── system/                            # 系统域 (全局规则)
    ├── AI_NAVIGATION_RULES.md        # AI导航规则
    └── DOCUMENTATION_MANAGEMENT_RULE.md  # 本文档
```

---

## 2. 物理层规范 (Physical Layer)

### 2.1 目录规则
*   所有文档必须存放在 `docs/` 目录下。
*   **严禁**在 `docs/` 根目录下直接存放 Markdown 文件。
*   必须根据文档的主题，将其归类到相应的子目录中：
    *   **前端相关** -> `docs/frontend/`
    *   **后端相关** -> `docs/backend/`
    *   **具体业务/功能方案** -> `docs/features/`
    *   **项目管理/报告文档** -> `docs/project/`
    *   **系统/全局规则** -> `docs/system/`

### 2.2 子文件夹规则
*   `frontend/` 和 `backend/` **可以**创建子文件夹进行更细粒度的分类。
    *   例如：`docs/frontend/components/`、`docs/backend/deployment/`
*   `system/` **不建议**创建子文件夹，保持扁平结构。

### 2.3 命名规范
*   **目录名**: 使用小写英文，连字符分隔 (kebab-case)，例如 `user-guide`。
*   **文件名**: 使用大写英文，下划线分隔 (SCREAMING_SNAKE_CASE) 以突出显示。
    *   例: `ARCHITECTURE.md`, `API_SPECIFICATION.md`

---

## 3. 逻辑层规范 (Logical Layer)

### 3.1 语言规范
*   文档主要语言为 **中文** (Chinese)。
*   代码中的注释和变量名保持英文。
*   专业术语首次出现时建议标注英文原文。

### 3.2 文档结构
每个 Markdown 文档应包含：
1.  **一级标题 (# Title)**: 清晰描述文档内容。
2.  **元数据 (Metadata)**: 在文末注明版本和最后更新日期。
3.  **引用 (References)**: 如果关联其他文档，必须使用相对路径链接。

---

## 4. 智能层规范 (Intelligence Layer)

### 4.1 AI 操作准则
当 User 要求 "创建文档" 或 "整理文档" 时，AI 必须：
1.  **检查**: 确认 `docs/` 下是否存在相关主题的目录。
2.  **归类**:
    *   前端通用规范 -> `docs/frontend/`
    *   后端通用规范 -> `docs/backend/`
    *   特定业务模块 -> `docs/features/`
    *   项目管理与报告 -> `docs/project/`
    *   系统/AI规则 -> `docs/system/`
3.  **更新**: 优先更新现有文档，避免创建内容重复的新文件。
4.  **禁止**: 严禁在 `docs/` 根目录创建文件。

### 4.2 文档与代码同步
*   每次修改代码逻辑后，**必须**主动检查是否需要更新对应的文档。
*   新增 API 接口 -> 更新 `docs/backend/API_SPECIFICATION.md`
*   新增数据库表 -> 更新 `docs/backend/DATABASE_SCHEMA.md`
*   新增 UI 组件 -> 更新 `docs/frontend/DESIGN_SYSTEM.md`

---

## 5. 快速参考 (Quick Reference)

| 前端架构 | `docs/frontend/` | `ARCHITECTURE.md` |
| UI设计规范 | `docs/frontend/` | `DESIGN_SYSTEM.md` |
| 后端开发指南 | `docs/backend/` | `BACKEND_DEVELOPMENT_GUIDELINES.md` |
| 数据库设计 | `docs/backend/` | `DATABASE_SCHEMA.md` |
| 业务功能方案 | `docs/features/` | `AI_INTELLIGENCE_IMPLEMENTATION.md` |
| 项目管理文档 | `docs/project/` | `THESIS_PLAN.md` |
| AI导航规则 | `docs/system/` | `AI_NAVIGATION_RULES.md` |

---
*版本: 2.1.0*
*最后更新: 2026-02-28*

# AI Roundtable 数据持久化逻辑文档

> **版本**: 5.0 | **状态**: ✅ 已实现（完整整合版）
>
> **最后更新**: 2026-05-02
>
> **相关文件**:
> - [ai_roundtable_complete.sql](../backend/sql/ai_roundtable_complete.sql) - 完整建表脚本 (9张表)

---

## 一、架构概览

### 技术选型

| 层级 | 技术 | 库/工具 |
|------|------|---------|
| 存储引擎 | MySQL | `mysql2` |
| 连接管理 | 连接池 | `lib/mysql.ts` |
| API 中间层 | Next.js API Routes | `app/api/*/route.ts` |
| 客户端封装 | fetch 封装 | `lib/db.ts` |
| 状态管理层 | React Context | `contexts/ChatContext.tsx` |
| Hook 封装 | Custom Hooks | `hooks/useDataPersistence.ts` 等 |
| 加密服务 | AES-256-GCM | `lib/crypto.ts` (Web Crypto API) |

### 架构图

```
浏览器 (React)                    Next.js 服务端                     MySQL
┌─────────────────┐    HTTP     ┌──────────────────┐    TCP 3306   ┌──────────────────────┐
│  ChatRoom/组件   │ →         │  API Routes      │ →            │  Database: ai_roundtable │
│  ChatContext     │    fetch   │  lib/mysql.ts     │              │  - conversations       │
│  lib/db.ts       │ ←         │  (连接池)          │ ←            │  - messages            │
│  Hooks           │            │                  │              │  - provider_configs    │
└─────────────────┘            └──────────────────┘              │  - proxy_configs       │
                                                                   │  - custom_providers    │
                                                                   │  - api_keys            │ ⭐v4
                                                                   │  - api_call_logs       │ ⭐v4
                                                                   │  - audit_logs          │ ⭐v4
                                                                   │  - api_alerts          │ ⭐v4
                                                                   └──────────────────────┘
```

---

## 二、数据模型

### 核心类型定义

**文件位置**: `types/` 目录

| 类型文件 | 主要类型 | 说明 |
|---------|---------|------|
| `chat.ts` | Message, Conversation, AIModel, ChatState | 核心聊天数据结构 |
| `provider.ts` | ProviderType, ProviderConfig, StreamChunk | 供应商配置与流式响应 |
| `proxy.ts` | ProxyConfig, ProxyStatus | v3.0 新增代理配置 |
| `custom-provider.ts` | CustomProvider, ModelEntry | v3.0 新增自定义供应商 |
| `api-key.ts` | ApiKeyInfo, KeySelectionResult | v4.0 多密钥管理类型 |

### 数据库表总览 (9张表)

**完整脚本**: [ai_roundtable_complete.sql](../backend/sql/ai_roundtable_complete.sql)

| # | 表名 | 版本 | 说明 | 关键特性 |
|---|------|------|------|---------|
| 1 | `conversations` | v1.0 | 会话元数据 | 支持多模型圆桌讨论状态 |
| 2 | `messages` | v1.0+v1.1 | 消息记录 | 外键→conversations(级联删除) + thinking_content字段 |
| 3 | `provider_configs` | v1.0 | 预定义供应商配置 | api_key字段将在v4.0迁移后废弃 |
| 4 | `proxy_configs` | v3.0 | 代理配置 | 全局/供应商级配置 + 连接状态监控 |
| 5 | `custom_providers` | v3.0 | 自定义供应商 | 支持OpenAI兼容协议 |
| 6 | `api_keys` | v4.0 | 多密钥存储 | AES-256-GCM加密 + 优先级 + 冷却机制 |
| 7 | `api_call_logs` | v4.0 | API调用日志 | 故障追踪 + 统计分析 |
| 8 | `audit_logs` | v4.0 | 审计日志 | 操作追溯 + 合规要求 |
| 9 | `api_alerts` | v4.0 | 告警记录 | 自动告警 + 确认机制 |

#### 表关系图

```
provider_configs ──┬──< api_keys (1:N)
custom_providers ──┘

api_keys ──< api_call_logs (1:N)

audit_logs (独立表)
api_alerts (独立表)
```

---

## 三、API 路由总览

### 已实现路由 (v1.0 - v3.0)

| 路由 | 方法 | 功能 | 版本 |
|------|------|------|------|
| `/api/conversations` | GET/POST | 会话列表/创建 | v1.0 |
| `/api/conversations/[id]` | PUT/DELETE | 会话更新/删除 | v1.0 |
| `/api/messages` | GET/POST/DELETE | 消息CRUD | v1.0 |
| `/api/provider-configs` | GET/POST | 供应商配置CRUD | v1.0 |
| `/api/chat` | POST | AI聊天(SSE+代理转发) | v1.0+ |
| `/api/proxy/config` | GET/POST | 代理配置CRUD | v3.0 |
| `/api/providers` | GET/POST | 自定义供应商CRUD | v3.0 |

### 规划中路由 (v4.0 多密钥管理)

| 路由 | 方法 | 功能 | 状态 |
|------|------|------|------|
| `/api/api-keys` | GET/POST | 密钥列表/创建 | 📋 规划 |
| `/api/api-keys/[id]` | GET/PUT/DELETE | 密钥详情/更新/删除 | 📋 规划 |
| `/api/api-keys/[id]/toggle` | POST | 切换启用状态 | 📋 规划 |
| `/api/api-keys/[id]/set-primary` | POST | 设为主密钥 | 📋 规划 |
| `/api/api-keys/failure-logs` | GET/DELETE | 失败日志查询/清理 | 📋 规划 |
| `/api/api-keys/health-status` | GET | 健康状态汇总 | 📋 规划 |
| `/api/api-keys/alerts` | GET | 活跃告警列表 | 📋 规划 |
| `/api/api-keys/stats` | GET | 统计数据分析 | 📋 规划 |

---

## 四、数据流关键点

### 保存策略

| 场景 | 是否保存 | 说明 |
|------|---------|------|
| 用户消息 | ✅ 立即保存 | role === 'user' |
| AI回复完成 | ✅ 保存 | isStreaming: true → false |
| 点击停止按钮 | ✅ 保存 | 保留已生成内容 |
| 出现错误 | ✅ 保存 | 记录错误信息 |
| 流式传输chunk | ❌ 不保存 | 避免频繁写入 |

### 级联删除关系

- `conversations` 删除 → `messages` 级联删除
- `provider_configs` 删除 → `api_keys` 逻辑关联清理
- `custom_providers` 删除 → `api_keys` + `proxy_configs` 清理
- `api_keys` 删除 → `api_call_logs` 逻辑关联清理

### 代理转发流程 (v3.0)

**流程**: `/api/chat` → 查询 `proxy_configs` → 供应商级配置优先 → 回退全局配置 → 创建ProxyAgent → 注入fetch请求

### 密钥轮换流程 (v4.0 规划)

**核心服务**: [key-rotation.ts](../../lib/services/key-rotation.ts)

```
用户发送消息 → /api/chat → KeyRotationService.selectBestKey()
  ├─ 内存缓存命中(TTL=30s) → 直接返回
  └─ 未命中 → 查询api_keys表
      → 过滤: is_active=true AND status=healthy/cooled_down
      → 按priority排序 → 选择最优密钥
      → 返回 selectedKey + fallbackChain

使用密钥调用API:
  ├─ 成功 → handleSuccess() (重置失败计数+记录日志)
  └─ 失败 → handleFailure() (计数+判断冷却阈值)
      ├─ failure_count >= 3 → 进入冷却(指数退避: 1min*2^n)
      └─ < 3 → 仅计数,继续使用
```

---

## 五、环境配置

### 必需 .env 变量

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=ai_roundtable

# v4.0 可选配置
ENCRYPTION_MASTER_KEY=your-master-password-for-api-keys
KEY_ROTATION_CACHE_TTL_MS=30000
COOLDOWN_THRESHOLD=3
ENABLE_HEALTH_MONITOR=true
```

### 数据库初始化

```bash
# 一键初始化（推荐）
mysql -u root -p < docs/backend/sql/ai_roundtable_complete.sql

# 或分步执行（如需升级现有数据库）
# Step 1: 基础表 (v1.0)
mysql -u root -p < docs/backend/sql/ai_roundtable_db.sql

# Step 2: 扩展表 (v3.0)
mysql -u root -p < docs/backend/sql/ai_roundtable_proxy_and_custom_providers.sql

# Step 3: 多密钥管理 (v4.0)
mysql -u root -p < docs/backend/sql/ai_roundtable_multi_key_management.sql

# Step 4: 思考内容字段 (v1.1迁移)
mysql -u root -p < docs/backend/sql/ai_roundtable_thinking_content.sql
```

---

## 六、核心文件索引

### 服务端核心文件

| 文件 | 职责 | 版本 |
|------|------|------|
| [lib/mysql.ts](../../lib/mysql.ts) | MySQL连接池 | v1.0 |
| [lib/db.ts](../../lib/db.ts) | 客户端API封装 | v1.0 |
| [lib/crypto.ts](../../lib/crypto.ts) | AES-256-GCM加密服务 | v1.0+ |
| [contexts/ChatContext.tsx](../../contexts/ChatContext.tsx) | 状态管理+保存时机控制 | v1.0 |

### Hooks 层

| 文件 | 职责 | 版本 |
|------|------|------|
| [hooks/useDataPersistence.ts](../../hooks/useDataPersistence.ts) | 会话/消息持久化 | v1.0 |
| [hooks/useProviderConfig.ts](../../hooks/useProviderConfig.ts) | 预定义供应商配置 | v1.0 |
| [hooks/useProxyConfig.ts](../../hooks/useProxyConfig.ts) | 代理配置 | v3.0 |
| [hooks/useProviderManager.ts](../../hooks/useProviderManager.ts) | 自定义供应商管理 | v3.0 |

### 服务层 (v4.0 规划)

| 文件 | 职责 | 状态 |
|------|------|------|
| `lib/services/key-rotation.ts` | 密钥轮换核心服务 | 📋 规划 |
| `lib/services/health-monitor.ts` | 健康监控服务 | 📋 规划 |
| `lib/services/alert-manager.ts` | 告警管理服务 | 📋 规划 |

### API 路由文件

**目录**: `app/api/`

| 子目录 | 文件 | 职责 | 版本 |
|--------|------|------|------|
| `conversations/` | route.ts, [id]/route.ts | 会话CRUD | v1.0 |
| `messages/` | route.ts | 消息CRUD | v1.0 |
| `provider-configs/` | route.ts, [provider]/route.ts | 供应商配置 | v1.0 |
| `chat/` | route.ts | AI对话(代理+自定义供应商) | v1.0+ |
| `proxy/` | config/route.ts, test/route.ts | 代理配置+测试 | v3.0 |
| `providers/` | route.ts, [id]/route.ts | 自定义供应商CRUD | v3.0 |
| `api-keys/` | 多个路由文件 | 多密钥管理 | 📋 v4.0 |

### 前端组件

**目录**: `components/settings/`, `app/settings/`

| 文件 | 说明 | 版本 |
|------|------|------|
| `ApiKeyManager.tsx` | API密钥管理(单密钥) | v1.0 |
| `ProxyClient.tsx`, `ProxyConfigPanel.tsx` | 代理配置页面 | v3.0 |
| `ProvidersClient.tsx`, `ProviderCard.tsx` | 供应商管理页面 | v3.0 |
| `MultiKeyClient.tsx`, `KeyItem.tsx` | 多密钥管理UI | 📋 v4.0 |
| `HealthDashboard.tsx` | 健康仪表盘 | 📋 v4.0 |

---

## 七、调试指南

### 快速验证数据库

**来源**: [ai_roundtable_complete.sql:340-355](../backend/sql/ai_roundtable_complete.sql#L340-L355)

```sql
-- 显示所有表
SHOW TABLES;

-- 统计表数量（应为9张）
SELECT COUNT(*) as total_tables FROM information_schema.tables WHERE table_schema = 'ai_roundtable';

-- 验证关键索引
SELECT table_name, index_name, column_name FROM information_schema.statistics WHERE table_schema = 'ai_roundtable' AND index_name != 'PRIMARY' ORDER BY table_name;
```

### 常用查询示例

**详细调试SQL**: 请参考 [ai_roundtable_complete.sql](../backend/sql/ai_roundtable_complete.sql) 第五部分验证脚本及注释中的示例查询

#### 基础查询

```sql
USE ai_roundtable;

-- 查看会话列表
SELECT * FROM conversations ORDER BY updated_at DESC LIMIT 10;

-- 查看某会话的消息（含思考内容）
SELECT id, role, model_id, LEFT(content, 50) as content_preview,
       CASE WHEN thinking_content IS NOT NULL THEN '✅ 有思考内容' ELSE '❌ 无' END as has_thinking
FROM messages WHERE conversation_id = 'xxx' ORDER BY created_at ASC;
```

#### v4.0 多密钥管理查询

```sql
-- 查看某供应商的所有密钥及状态
SELECT ak.*,
  CASE ak.status
    WHEN 'healthy' THEN '✅ 健康'
    WHEN 'cooled_down' THEN '⏳ 冷却中'
    WHEN 'disabled' THEN '❌ 已禁用'
    ELSE ak.status
  END as status_text
FROM api_keys ak WHERE ak.provider_id = 'gemini' ORDER BY ak.priority;

-- 查看最近1小时失败统计
SELECT provider_id, COUNT(*) as failures, error_type, AVG(response_time_ms) as avg_time
FROM api_call_logs WHERE is_success = 0 AND created_at > UNIX_TIMESTAMP(NOW() - INTERVAL 1 HOUR) * 1000 GROUP BY provider_id, error_type;

-- 查看各供应商健康汇总
SELECT provider_id, COUNT(*) as total,
  SUM(status='healthy') as healthy, SUM(status='cooled_down') as cooled,
  ROUND(SUM(total_successes)/NULLIF(SUM(total_successes+total_failures),0)*100,2) as success_rate
FROM api_keys GROUP BY provider_id;
```

### 故障排查清单

#### 基础检查 (v1.0 - v3.0)

- [ ] MySQL 服务是否运行？(`mysqladmin -u root -p ping`)
- [ ] 9 张表是否全部创建？(`SHOW TABLES;`)
- [ ] `.env` 配置是否正确？
- [ ] DevTools Network 面板中 API 请求状态码正常？

#### v4.0 多密钥管理专项检查

- [ ] 新增的 4 张表是否已创建？(api_keys, api_call_logs, audit_logs, api_alerts)
- [ ] `ENCRYPTION_MASTER_KEY` 环境变量是否设置？
- [ ] 密钥选择算法日志：`[KeyRotationService] Selected key: xxx for provider: gemini`
- [ ] 失败处理日志：`[KeyRotationService] Failure count: 3/3, entering cooldown`
- [ ] 告警触发日志：`[AlertManager] Alert triggered: consecutive_failures for deepseek`

### 常见问题

#### Q1: 创建密钥时提示"加密失败"
**原因**: `ENCRYPTION_MASTER_KEY` 未设置或 Web Crypto API 不可用
**解决**: 检查环境变量并测试 Node.js 版本支持

#### Q2: 密钥无法自动切换
**原因**: 缓存未过期 / 备用密钥禁用 / 所有密钥在冷却期
**解决**: 检查 `api_keys` 表中该供应商的所有密钥状态

#### Q3: 健康仪表盘显示"无数据"
**原因**: `api_call_logs` 表为空或定时任务未启动
**解决**: 检查是否有调用记录并确认 HealthMonitorScheduler 运行状态

---

## 八、版本历史

| 版本 | 日期 | 主要变更 | SQL文件 |
|------|------|---------|---------|
| **v1.0** | 2026-04-xx | 基础3张表 (conversations, messages, provider_configs) | ai_roundtable_db.sql |
| **v1.1** | 2026-05-02 | messages表添加thinking_content字段 | ai_roundtable_thinking_content.sql |
| **v3.0** | 2026-05-01 | 代理配置+自定义供应商 (+2张表) | ai_roundtable_proxy_and_custom_providers.sql |
| **v4.0** | 2026-05-02 | 多密钥管理系统 (+4张表) | ai_roundtable_multi_key_management.sql |
| **v5.0** | 2026-05-02 | ✨ **完整整合版本** (9张表合一) | **ai_roundtable_complete.sql** ⭐ |

---

## 附录: SQL 文件对照表

| 文件名 | 版本范围 | 表数量 | 用途 | 推荐度 |
|--------|---------|--------|------|--------|
| [ai_roundtable_complete.sql](../backend/sql/ai_roundtable_complete.sql) | **v1.0-v4.0** | **9张表** | **完整一键初始化** | ⭐⭐⭐ **强烈推荐** |
| ai_roundtable_db.sql | v1.0 | 3张表 | 基础表（旧数据库升级用） | ⭐⭐ 分步执行 |
| ai_roundtable_thinking_content.sql | v1.1 | 0张表(迁移) | 添加thinking_content字段 | ⭐⭐ 字段迁移 |
| ai_roundtable_proxy_and_custom_providers.sql | v3.0 | 2张表 | 代理+自定义供应商扩展 | ⭐⭐ 功能扩展 |
| ai_roundtable_multi_key_management.sql | v4.0 | 4张表 | 多密钥管理系统 | ⭐⭐ 高级功能 |

> **迁移建议**:
> - **新项目**: 直接使用 `ai_roundtable_complete.sql` 一键初始化
> - **已有v1.0/v3.0数据库**: 按版本顺序依次执行对应SQL文件
> - **生产环境**: 先备份再迁移，并在测试环境验证

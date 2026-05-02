# 多模型供应商API密钥管理系统开发计划

> **版本**: 1.0
> **创建日期**: 2026-05-02
> **状态**: 📋 规划中
> **基于项目**: ai-roundtable v3.0（MySQL + Next.js + React）

---

## 项目概述

### 需求背景

当前 `ai-roundtable` 系统采用**单密钥模式**管理各AI供应商的API配置（存储在 `provider_configs.api_key` 字段）。随着生产环境使用规模扩大，存在以下痛点：

1. **单点故障风险**：主密钥失效或达到速率限制时，服务完全中断
2. **缺乏负载均衡**：无法在多个密钥间分配请求，容易触发单key限额
3. **故障追踪困难**：API调用失败后缺乏详细的错误日志和统计分析
4. **监控能力不足**：无法实时查看各供应商的健康状态和可用性趋势

### 核心目标

构建企业级的**多密钥管理与故障监控系统**，实现：

- ✅ 每个供应商支持**多密钥池**（主密钥 + N个备用密钥）
- ✅ **智能故障切换**：主密钥失效时自动切换到备用密钥（<500ms延迟）
- ✅ **实时监控仪表盘**：展示各供应商健康状态、失败率、响应时间
- ✅ **完善的审计日志**：记录所有密钥操作和API调用失败详情
- ✅ **敏感信息加密**：使用AES-256-GCM加密存储所有API密钥

### 功能清单

| 模块 | 功能点 | 优先级 | 复杂度 |
|------|--------|--------|--------|
| **多密钥管理** | 密钥CRUD（创建/读取/更新/删除） | P0 | 中 |
| **多密钥管理** | 密钥优先级排序与权重配置 | P0 | 中 |
| **多密钥管理** | 密钥热重载（运行时切换，无服务中断） | P0 | 高 |
| **多密钥管理** | 密钥状态管理（启用/禁用/冷却） | P0 | 低 |
| **故障切换** | 主密钥失效自动切换算法 | P0 | 高 |
| **故障切换** | 密钥冷却机制（连续失败后暂时禁用） | P0 | 中 |
| **故障切换** | 密钥恢复检测（定期探活恢复可用密钥） | P1 | 中 |
| **监控告警** | API调用失败日志记录 | P0 | 中 |
| **监控告警** | 实时健康状态统计（成功率/失败率/响应时间） | P0 | 高 |
| **监控告警** | 连续失败阈值告警通知 | P1 | 中 |
| **监控告警** | 历史数据导出功能 | P2 | 低 |
| **数据安全** | AES-256-GCM密钥加密存储 | P0 | 中 |
| **数据安全** | 操作审计日志（谁、何时、做了什么） | P1 | 低 |
| **前端UI** | 多密钥管理界面（列表/表单/状态指示） | P0 | 中 |
| **前端UI** | 健康状态仪表盘（图表/指标卡片） | P0 | 高 |
| **前端UI** | 失败日志查看器（筛选/排序/分页） | P1 | 中 |

---

## 技术方案

### 架构设计

```
┌─────────────────────────────────────────────────────────────────────┐
│                        前端层 (React + Tailwind)                      │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐   │
│  │ MultiKeyManager  │  │ HealthDashboard  │  │ FailureLogViewer │   │
│  │ (密钥管理组件)    │  │ (健康状态仪表盘)  │  │ (失败日志查看器)  │   │
│  └────────┬─────────┘  └────────┬─────────┘  └────────┬─────────┘   │
│           │                    │                    │              │
│           └────────────────────┼────────────────────┘              │
│                                ▼                                   │
│                        useMultiKeyManager Hook                     │
│                        (状态管理 + API调用)                         │
└────────────────────────────────┬────────────────────────────────────┘
                                 │ HTTP (fetch)
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    API路由层 (Next.js API Routes)                    │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │ /api/api-keys                                                │    │
│  │ ├─ GET    获取供应商的所有密钥                                │    │
│  │ ├─ POST   创建新密钥                                         │    │
│  │ ├─ PUT    更新密钥属性（优先级/启用状态）                      │    │
│  │ └─ DELETE 删除密钥                                           │    │
│  ├─────────────────────────────────────────────────────────────┤    │
│  │ /api/api-keys/[id]                                           │    │
│  │ ├─ GET    获取单个密钥详情                                    │    │
│  │ ├─ PUT    更新单个密钥                                       │    │
│  │ └─ DELETE 删除单个密钥                                       │    │
│  ├─────────────────────────────────────────────────────────────┤    │
│  │ /api/api-keys/[id]/toggle                                    │    │
│  │ └─ POST   切换密钥启用/禁用状态                               │    │
│  ├─────────────────────────────────────────────────────────────┤    │
│  │ /api/api-keys/failure-logs                                   │    │
│  │ ├─ GET    获取失败日志（支持筛选/排序/分页）                   │    │
│  │ └─ DELETE 清理历史日志                                       │    │
│  ├─────────────────────────────────────────────────────────────┤    │
│  │ /api/api-keys/health-status                                  │    │
│  │ └─ GET    获取所有供应商健康状态汇总                          │    │
│  ├─────────────────────────────────────────────────────────────┤    │
│  │ /api/api-keys/alerts                                         │    │
│  │ ├─ GET    获取活跃告警列表                                   │    │
│  │ └─ POST   确认告警（标记为已读）                              │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                     │
│  核心业务逻辑：                                                      │
│  ┌──────────────────────┐  ┌──────────────────────┐                │
│  │ KeyRotationService   │  │ HealthMonitor        │                │
│  │ (密钥轮换服务)       │  │ (健康监控服务)       │                │
│  └──────────────────────┘  └──────────────────────┘                │
└────────────────────────────────┬────────────────────────────────────┘
                                 │ MySQL连接池
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        数据库层 (MySQL 8.0+)                        │
│                                                                     │
│  现有表：                                                            │
│  ├─ provider_configs     (预定义供应商配置 - 保持兼容)               │
│  ├─ custom_providers     (自定义供应商 - 扩展支持)                  │
│  ├─ proxy_configs        (代理配置)                                 │
│  ├─ conversations        (会话)                                     │
│  └─ messages             (消息)                                     │
│                                                                     │
│  新增表：                                                            │
│  ├─ api_keys             (多密钥存储) ⭐                            │
│  ├─ api_call_logs        (调用日志) ⭐                              │
│  └─ audit_logs           (审计日志) ⭐                              │
└─────────────────────────────────────────────────────────────────────┘
```

### 技术选型

| 层级 | 技术 | 说明 | 兼容性 |
|------|------|------|--------|
| **数据库** | MySQL 8.0+ (InnoDB) | 复用现有连接池 `lib/mysql.ts` | ✅ 完全兼容 |
| **加密** | AES-256-GCM (Web Crypto API) | 复用现有 `lib/crypto.ts` | ✅ 已有实现 |
| **缓存** | 内存缓存 (Map/WeakMap) | 密钥热重载，避免频繁查DB | 🆕 新增 |
| **调度** | setInterval / node-cron | 定期健康检查和密钥恢复 | 🆕 新增依赖 |
| **前端图表** | Recharts 或轻量级方案 | 健康状态可视化 | 🆕 新增依赖 |
| **实时通信** | Server-Sent Events (SSE) | 实时推送告警通知 | 🆕 可选 |

---

## 数据库设计（SQL DDL）

### 表6: api_keys（多密钥存储表）

```sql
-- ============================================================
-- 表 6: api_keys (API密钥多密钥管理表)
-- 存储每个供应商的多个API密钥及其元数据
-- ============================================================
CREATE TABLE IF NOT EXISTS `api_keys` (
  -- 主键
  `id`                  VARCHAR(36)      NOT NULL COMMENT '密钥唯一标识 (UUID)',

  -- 供应商关联
  `provider_id`         VARCHAR(50)      NOT NULL COMMENT '关联的供应商ID (provider_configs.id 或 custom_providers.id)',
  `provider_type`       VARCHAR(20)      NOT NULL COMMENT '供应商类型: predefined/custom',

  -- 密钥信息（加密存储）
  `key_name`            VARCHAR(100)     NOT NULL DEFAULT 'default' COMMENT '密钥名称 (用户自定义标识)',
  `encrypted_key`       TEXT             NOT NULL COMMENT 'AES-256-GCM加密后的密钥',
  `key_fingerprint`     VARCHAR(64)      NOT NULL COMMENT '密钥指纹 (SHA-256前64位, 用于去重)',
  `mask_display`        VARCHAR(20)      NOT NULL COMMENT '脱敏显示 (sk-****abcd)',

  -- 优先级与权重
  `priority`            INT              NOT NULL DEFAULT 100 COMMENT '优先级 (数值越小优先级越高, 主密钥=1)',
  `weight`              INT              NOT NULL DEFAULT 100 COMMENT '负载权重 (用于加权轮询, 默认等权)',

  -- 状态管理
  `is_active`           TINYINT(1)       NOT NULL DEFAULT 1 COMMENT '是否启用',
  `is_primary`          TINYINT(1)       NOT NULL DEFAULT 0 COMMENT '是否为主密钥 (每个供应商仅1个)',
  `status`              VARCHAR(20)      NOT NULL DEFAULT 'healthy' COMMENT '当前状态: healthy/cooled_down/disabled/expired/rate_limited',

  -- 冷却机制
  `failure_count`       INT              NOT NULL DEFAULT 0 COMMENT '连续失败次数',
  `last_failure_at`     BIGINT           DEFAULT NULL COMMENT '最后失败时间戳 (毫秒)',
  `cooldown_until`      BIGINT           DEFAULT NULL COMMENT '冷却结束时间戳 (毫秒)',
  `total_failures`      INT              NOT NULL DEFAULT 0 COMMENT '累计失败次数',
  `total_successes`     INT              NOT NULL DEFAULT 0 COMMENT '累计成功次数',

  -- 统计信息
  `last_used_at`        BIGINT           DEFAULT NULL COMMENT '最后使用时间戳',
  `usage_count_today`   INT              NOT NULL DEFAULT 0 COMMENT '今日使用次数',
  `usage_count_total`   INT              NOT NULL DEFAULT 0 COMMENT '总使用次数',

  -- 元数据
  `created_by`          VARCHAR(50)      DEFAULT NULL COMMENT '创建者 (系统/system 或 用户ID)',
  `notes`               VARCHAR(500)     DEFAULT NULL COMMENT '备注信息',
  `expires_at`          BIGINT           DEFAULT NULL COMMENT '过期时间戳 (NULL=永不过期)',

  -- 时间戳
  `created_at`          BIGINT           NOT NULL COMMENT '创建时间戳 (毫秒)',
  `updated_at`          BIGINT           NOT NULL COMMENT '更新时间戳 (毫秒)',

  -- 主键与索引
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_provider_keyname` (`provider_id`, `key_name`),
  INDEX `idx_provider_id` (`provider_id`),
  INDEX `idx_provider_type` (`provider_type`),
  INDEX `idx_priority` (`priority`),
  INDEX `idx_status` (`status`),
  INDEX `idx_is_active` (`is_active`),
  INDEX `idx_cooldown` (`cooldown_until`),
  INDEX `idx_last_failure` (`last_failure_at`),
  INDEX `idx_created_at` (`created_at`),

  -- 外键约束
  CONSTRAINT `fk_apikeys_provider_predefined`
    FOREIGN KEY (`provider_id`)
    REFERENCES `provider_configs` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT `fk_apikeys_provider_custom`
    FOREIGN KEY (`provider_id`)
    REFERENCES `custom_providers` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API密钥多密钥管理表';
```

#### 设计说明

**字段设计理由**：

1. **双外键约束**：由于 `provider_id` 可能指向 `provider_configs` 或 `custom_providers`，使用两个FOREIGN KEY并配合应用层逻辑判断
2. **加密存储**：`encrypted_key` 使用AES-256-GCM加密，复用现有 [`lib/crypto.ts`](file:///d:/react_code/ai-roundtable/lib/crypto.ts) 的 `encryptData()` 函数
3. **密钥指纹**：`key_fingerprint` 存储原始密钥的SHA-256哈希前64位，用于防止重复添加相同密钥
4. **脱敏显示**：`mask_display` 存储类似 `sk-****abcd` 的格式，前端可直接显示无需解密
5. **优先级系统**：
   - `priority`: 数值越小越优先（主密钥=1，备用密钥=2,3,4...）
   - `weight`: 支持加权轮询（例如主密钥权重70%，备用密钥30%）
6. **状态机**：`status` 字段支持多种状态，详见[密钥状态机](#密钥状态机)章节
7. **冷却机制**：`cooldown_until` 记录冷却结束时间，到期后自动恢复

---

### 表7: api_call_logs（API调用日志表）

```sql
-- ============================================================
-- 表 7: api_call_logs (API调用日志表)
-- 记录每次API调用的详细信息，用于故障追踪和分析
-- ============================================================
CREATE TABLE IF NOT EXISTS `api_call_logs` (
  -- 主键
  `id`                  VARCHAR(36)      NOT NULL COMMENT '日志唯一标识 (UUID)',

  -- 关联信息
  `api_key_id`          VARCHAR(36)      NOT NULL COMMENT '使用的密钥ID (api_keys.id)',
  `provider_id`         VARCHAR(50)      NOT NULL COMMENT '供应商ID',
  `conversation_id`     VARCHAR(36)      DEFAULT NULL COMMENT '会话ID (可选)',

  -- 请求信息
  `request_model`       VARCHAR(100)     NOT NULL COMMENT '请求的模型ID',
  `request_method`      VARCHAR(10)      NOT NULL DEFAULT 'POST' COMMENT 'HTTP方法',
  `request_url`         VARCHAR(500)     NOT NULL COMMENT '请求URL (脱敏处理)',
  `request_params`      JSON             DEFAULT NULL COMMENT '请求参数 (敏感信息已移除)',

  -- 响应信息
  `response_status`     INT              DEFAULT NULL COMMENT 'HTTP状态码',
  `response_time_ms`    INT              DEFAULT NULL COMMENT '响应时间 (毫秒)',
  `error_code`          VARCHAR(50)      DEFAULT NULL COMMENT '错误码 (供应商特定)',
  `error_message`       TEXT             DEFAULT NULL COMMENT '错误消息',
  `error_type`          VARCHAR(30)      DEFAULT NULL COMMENT '错误类型: network/auth/rate_limit/server_error/timeout',
  `is_success`          TINYINT(1)       NOT NULL DEFAULT 1 COMMENT '是否成功',

  -- Token统计
  `prompt_tokens`       INT              DEFAULT NULL COMMENT '输入Token数',
  `completion_tokens`   INT              DEFAULT NULL COMMENT '输出Token数',
  `total_tokens`        INT              DEFAULT NULL COMMENT '总Token数',

  -- 时间戳
  `created_at`          BIGINT           NOT NULL COMMENT '创建时间戳 (毫秒)',

  -- 主键与索引
  PRIMARY KEY (`id`),
  INDEX `idx_api_key_id` (`api_key_id`),
  INDEX `idx_provider_id` (`provider_id`),
  INDEX `idx_conversation_id` (`conversation_id`),
  INDEX `idx_is_success` (`is_success`),
  INDEX `idx_response_status` (`response_status`),
  INDEX `idx_error_type` (`error_type`),
  INDEX `idx_created_at` (`created_at`),
  INDEX `idx_error_time` (`is_success`, `created_at`),  -- 复合索引：快速查询失败日志

  -- 外键约束
  CONSTRAINT `fk_log_apikey`
    FOREIGN KEY (`api_key_id`)
    REFERENCES `api_keys` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API调用日志表';

-- 分区策略 (可选，大数据量场景)
-- ALTER TABLE api_call_logs PARTITION BY RANGE (TO_DAYS(FROM_UNIXTIME(created_at/1000))) (
--   PARTITION p20260501 VALUES LESS THAN (TO_DAYS('2026-05-02')),
--   PARTITION p20260502 VALUES LESS THAN (TO_DAYS('2026-05-03')),
--   PARTITION p_future VALUES LESS THAN MAXVALUE
-- );
```

#### 设计说明

**字段设计理由**：

1. **完整追踪链路**：通过 `api_key_id` + `provider_id` + `conversation_id` 可完整追溯一次调用
2. **错误分类**：`error_type` 将错误归类为5种类型，便于统计分析
3. **性能优化**：复合索引 `(is_success, created_at)` 优化"查询最近N条失败日志"的场景
4. **数据脱敏**：`request_url` 和 `request_params` 不包含敏感信息（如apiKey）
5. **分区支持**：注释提供按日期分区的SQL，适用于高并发场景

---

### 表8: audit_logs（审计日志表）

```sql
-- ============================================================
-- 表 8: audit_logs (审计日志表)
-- 记录所有敏感操作，确保可追溯性
-- ============================================================
CREATE TABLE IF NOT EXISTS `audit_logs` (
  -- 主键
  `id`                  VARCHAR(36)      NOT NULL COMMENT '日志唯一标识 (UUID)',

  -- 操作信息
  `action`              VARCHAR(50)      NOT NULL COMMENT '操作类型: create/update/delete/toggle/import/export/test',
  `target_type`         VARCHAR(30)      NOT NULL COMMENT '目标类型: api_key/provider_config/system',
  `target_id`           VARCHAR(50)      NOT NULL COMMENT '目标对象ID',

  -- 操作者
  `operator`            VARCHAR(50)      NOT NULL DEFAULT 'system' COMMENT '操作者: system/user/admin',
  `operator_ip`         VARCHAR(45)      DEFAULT NULL COMMENT '操作者IP地址',

  -- 变更详情 (JSON格式)
  `old_value`           JSON             DEFAULT NULL COMMENT '变更前的值 (敏感字段已脱敏)',
  `new_value`           JSON             DEFAULT NULL COMMENT '变更后的值 (敏感字段已脱敏)',

  -- 结果
  `result`              VARCHAR(20)      NOT NULL DEFAULT 'success' COMMENT '结果: success/failed/partial',
  `message`             TEXT             DEFAULT NULL COMMENT '附加消息',

  -- 时间戳
  `created_at`          BIGINT           NOT NULL COMMENT '创建时间戳 (毫秒)',

  -- 主键与索引
  PRIMARY KEY (`id`),
  INDEX `idx_action` (`action`),
  INDEX `idx_target_type` (`target_type`),
  INDEX `idx_target_id` (`target_id`),
  INDEX `idx_operator` (`operator`),
  INDEX `idx_created_at` (`created_at`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='审计日志表';
```

---

### 数据迁移脚本

将现有 `provider_configs.api_key` 迁移到新的 `api_keys` 表：

```sql
-- ============================================================
-- 数据迁移脚本：从 provider_configs 迁移到 api_keys
-- 仅执行一次！迁移完成后可删除此脚本
-- ============================================================

-- 为每个现有的供应商配置创建默认的主密钥记录
INSERT INTO `api_keys` (
  `id`, `provider_id`, `provider_type`,
  `key_name`, `encrypted_key`, `key_fingerprint`, `mask_display`,
  `priority`, `weight`, `is_active`, `is_primary`, `status`,
  `created_by`, `created_at`, `updated_at`
)
SELECT
  UUID() as id,
  pc.id as provider_id,
  'predefined' as provider_type,
  'primary-key' as key_name,
  -- 注意：这里需要应用层先加密再插入，此处仅为示例
  pc.api_key as encrypted_key,
  CONCAT('fp_', SHA2(pc.api_key, 256)) as key_fingerprint,
  CASE
    WHEN LENGTH(pc.api_key) > 12 THEN
      CONCAT(LEFT(pc.api_key, 3), '****', RIGHT(pc.api_key, 4))
    ELSE
      '***masked***'
  END as mask_display,
  1 as priority,    -- 设为主密钥，最高优先级
  100 as weight,    -- 默认权重
  CASE WHEN pc.api_key != '' AND pc.api_key IS NOT NULL THEN 1 ELSE 0 END as is_active,
  1 as is_primary,  -- 标记为主密钥
  CASE WHEN pc.api_key != '' AND pc.api_key IS NOT NULL THEN 'healthy' ELSE 'disabled' END as status,
  'migration' as created_by,
  UNIX_TIMESTAMP(NOW()) * 1000 as created_at,
  UNIX_TIMESTAMP(NOW()) * 1000 as updated_at
FROM `provider_configs` pc
WHERE pc.api_key IS NOT NULL AND pc.api_key != '';

-- 验证迁移结果
SELECT COUNT(*) as migrated_count FROM `api_keys` WHERE `provider_type` = 'predefined';
```

---

## 后端API路由设计

### API端点清单

| 路由 | 方法 | 功能 | 认证 | 预计耗时 |
|------|------|------|------|---------|
| `/api/api-keys` | GET | 获取所有供应商的密钥列表 | 无 | <200ms |
| `/api/api-keys` | POST | 创建新密钥 | 无 | <300ms (含加密) |
| `/api/api-keys/[id]` | GET | 获取单个密钥详情 | 无 | <100ms |
| `/api/api-keys/[id]` | PUT | 更新密钥属性 | 无 | <200ms |
| `/api/api-keys/[id]` | DELETE | 删除密钥 | 无 | <150ms |
| `/api/api-keys/[id]/toggle` | POST | 切换启用/禁用 | 无 | <150ms |
| `/api/api-keys/[id]/set-primary` | POST | 设为主密钥 | 无 | <300ms (含事务) |
| `/api/api-keys/provider/[providerId]` | GET | 获取某供应商的所有密钥 | 无 | <100ms |
| `/api/api-keys/failure-logs` | GET | 获取失败日志 | 无 | <500ms (含聚合) |
| `/api/api-keys/failure-logs` | DELETE | 清理历史日志 | 无 | <1000ms |
| `/api/api-keys/health-status` | GET | 获取健康状态汇总 | 无 | <800ms (含计算) |
| `/api/api-keys/alerts` | GET | 获取活跃告警 | 无 | <300ms |
| `/api/api-keys/alerts/[id]/acknowledge` | POST | 确认告警 | 无 | <150ms |
| `/api/api-keys/stats` | GET | 获取统计数据 | 无 | <600ms |

### 详细接口定义

#### 1. GET /api/api-keys

**获取所有供应商的密钥列表**

**Query Parameters**:
```typescript
interface GetApiKeysQuery {
  providerId?: string;      // 可选：筛选供应商
  status?: string;          // 可选：筛选状态 (healthy/cooled_down/disabled)
  isActive?: boolean;       // 可选：筛选启用状态
  includeMasked?: boolean;  // 可选：是否返回脱敏后的密钥 (默认true)
}
```

**Response 200**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid-xxx",
      "providerId": "gemini",
      "providerType": "predefined",
      "keyName": "primary-key",
      "maskDisplay": "sk-****abcd",
      "priority": 1,
      "weight": 100,
      "isActive": true,
      "isPrimary": true,
      "status": "healthy",
      "failureCount": 0,
      "totalFailures": 0,
      "totalSuccesses": 1523,
      "lastUsedAt": 1714637800000,
      "createdAt": 1714550400000,
      "updatedAt": 1714637800000
    }
  ],
  "meta": {
    "total": 15,
    "providersCount": 5,
    "healthyKeys": 12,
    "cooledDownKeys": 2,
    "disabledKeys": 1
  }
}
```

---

#### 2. POST /api/api-keys

**创建新密钥**

**Request Body**:
```typescript
interface CreateApiKeyRequest {
  providerId: string;       // 供应商ID (必填)
  providerType?: 'predefined' | 'custom';  // 供应商类型 (默认predefined)
  keyName: string;          // 密钥名称 (必填，唯一)
  apiKey: string;           // 明文密钥 (必填，将在后端加密)
  priority?: number;        // 优先级 (默认自动计算：当前最大值+1)
  weight?: number;          // 权重 (默认100)
  notes?: string;           // 备注
  expiresAt?: number;       // 过期时间戳 (可选)
}
```

**Response 201**:
```json
{
  "success": true,
  "data": {
    "id": "uuid-new-key",
    "message": "密钥创建成功",
    "warning": null  // 如果是重复密钥则提示
  },
  "auditLogId": "audit-uuid"
}
```

**Error Responses**:
- `400 Bad Request`: 缺少必填字段或格式错误
- `409 Conflict`: 同一供应商下已存在相同 `keyName`
- `500 Internal Server Error`: 加密失败或数据库错误

---

#### 3. PUT /api/api-keys/[id]

**更新密钥属性**

⚠️ **注意**：不允许直接更新密钥值，必须删除旧密钥后创建新密钥

**Request Body**:
```typescript
interface UpdateApiKeyRequest {
  keyName?: string;         // 重命名
  priority?: number;        // 调整优先级
  weight?: number;          // 调整权重
  isActive?: boolean;       // 启用/禁用
  notes?: string;           // 更新备注
  expiresAt?: number | null; // 设置或清除过期时间
}
```

**Response 200**:
```json
{
  "success": true,
  "data": {
    "id": "uuid-xxx",
    "updatedFields": ["priority", "weight", "notes"],
    "previousValues": {
      "priority": 2,
      "weight": 100
    }
  }
}
```

---

#### 4. POST /api/api-keys/[id]/toggle

**快速切换密钥启用/禁用状态**

**Response 200**:
```json
{
  "success": true,
  "data": {
    "id": "uuid-xxx",
    "previousState": true,
    "currentState": false,
    "action": "disabled"
  }
}
```

---

#### 5. POST /api/api-keys/[id]/set-primary

**将某个密钥设为主密钥**

**业务逻辑**：
1. 开启数据库事务
2. 将该供应商原主密钥的 `is_primary` 设为 `false`
3. 将目标密钥的 `is_primary` 设为 `true`，`priority` 设为 `1`
4. 调整其他密钥的优先级（保持顺序）
5. 提交事务
6. 写入审计日志

**Response 200**:
```json
{
  "success": true,
  "data": {
    "newPrimaryKeyId": "uuid-xxx",
    "previousPrimaryKeyId": "uuid-old-primary",
    "adjustedKeysCount": 3  // 被调整优先级的其他密钥数量
  }
}
```

---

#### 6. GET /api/api-keys/failure-logs

**获取失败日志（支持高级筛选）**

**Query Parameters**:
```typescript
interface GetFailureLogsQuery {
  page?: number;            // 页码 (默认1)
  pageSize?: number;        // 每页数量 (默认20, 最大100)
  providerId?: string;      // 按供应商筛选
  apiKeyId?: string;        // 按密钥筛选
  errorType?: string;       // 按错误类型筛选 (network/auth/rate_limit/server_error/timeout)
  statusCode?: number;      // 按HTTP状态码筛选
  startDate?: number;       // 开始时间戳
  endDate?: number;         // 结束时间戳
  sortBy?: string;          // 排序字段 (created_at/response_time_ms/error_count)
  sortOrder?: 'asc' | 'desc'; // 排序方向 (默认desc)
}
```

**Response 200**:
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": "log-uuid",
        "apiKeyId": "key-uuid",
        "providerId": "gemini",
        "requestModel": "gemini-1.5-pro",
        "responseStatus": 429,
        "responseTimeMs": 1234,
        "errorCode": "RATE_LIMIT_EXCEEDED",
        "errorMessage": "Resource has been exhausted (e.g. check quota).",
        "errorType": "rate_limit",
        "isSuccess": false,
        "createdAt": 1714637800000
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "totalItems": 156,
      "totalPages": 8,
      "hasNext": true,
      "hasPrev": false
    },
    "summary": {
      "totalFailures": 156,
      "uniqueProviders": 4,
      "uniqueApiKeys": 7,
      "errorTypeDistribution": {
        "rate_limit": 89,
        "network": 34,
        "server_error": 23,
        "timeout": 10
      },
      "avgResponseTime": 2345
    }
  }
}
```

---

#### 7. GET /api/api-keys/health-status

**获取所有供应商的健康状态汇总（仪表盘数据源）**

**Response 200**:
```json
{
  "success": true,
  "data": {
    "timestamp": 1714637800000,
    "overallHealth": "good",  // excellent/good/warning/critical
    "providers": [
      {
        "providerId": "gemini",
        "providerName": "Google Gemini",
        "status": "healthy",
        "totalKeys": 3,
        "activeKeys": 2,
        "healthyKeys": 2,
        "cooledDownKeys": 1,
        "primaryKey": {
          "id": "uuid-primary",
          "keyName": "primary-key",
          "status": "healthy",
          "uptimePercentage": 99.2
        },
        "stats": {
          "totalCalls24h": 1523,
          "successes24h": 1498,
          "failures24h": 25,
          "successRate": 98.36,
          "avgResponseTimeMs": 1234,
          "lastFailureAt": 1714637000000,
          "consecutiveFailures": 0
        },
        "alerts": []
      },
      {
        "providerId": "deepseek",
        "providerName": "DeepSeek",
        "status": "warning",
        "totalKeys": 2,
        "activeKeys": 2,
        "healthyKeys": 1,
        "cooledDownKeys": 1,
        "primaryKey": {
          "id": "uuid-ds-primary",
          "keyName": "production-key",
          "status": "healthy",
          "uptimePercentage": 95.8
        },
        "stats": {
          "totalCalls24h": 892,
          "successes24h": 856,
          "failures24h": 36,
          "successRate": 95.96,
          "avgResponseTimeMs": 2156,
          "lastFailureAt": 1714637500000,
          "consecutiveFailures": 3
        },
        "alerts": [
          {
            "id": "alert-uuid",
            "type": "consecutive_failures",
            "severity": "warning",
            "message": "DeepSeek 连续失败 3 次",
            "triggeredAt": 1714637500000,
            "threshold": 5,
            "currentValue": 3
          }
        ]
      }
    ]
  }
}
```

---

## 前端组件结构

### 页面结构

```
app/settings/
├── api-keys/                    # 多密钥管理页面 (重构现有页面)
│   ├── page.tsx                 # 页面入口
│   └── layout.tsx               # 布局 (继承settings布局)
│
components/settings/
├── MultiKeyClient.tsx           # 客户端容器组件 ("use client")
│   ├── MultiKeyProviderCard.tsx # 单个供应商的密钥卡片
│   │   ├── KeyItem.tsx          # 单个密钥项 (显示/编辑/删除)
│   │   ├── AddKeyModal.tsx      # 添加新密钥弹窗
│   │   ├── KeyPriorityEditor.tsx# 优先级拖拽排序器
│   │   └── KeyStatusBar.tsx     # 密钥状态指示条 (健康/冷却/禁用)
│   │
│   ├── HealthDashboard.tsx      # 健康状态仪表盘面板
│   │   ├── ProviderHealthCard.tsx   # 供应商健康卡片
│   │   ├── SuccessRateChart.tsx    # 成功率趋势图 (折线图)
│   │   ├── ResponseTimeChart.tsx   # 响应时间分布图 (柱状图)
│   │   ├── ErrorDistributionPie.tsx# 错误类型分布饼图
│   │   └── AlertList.tsx           # 活跃告警列表
│   │
│   ├── FailureLogViewer.tsx     # 失败日志查看器
│   │   ├── LogFilters.tsx        # 筛选器栏 (供应商/类型/时间范围)
│   │   ├── LogTable.tsx          # 日志表格 (可排序/分页)
│   │   ├── LogDetailModal.tsx    # 日志详情弹窗
│   │   └── ExportButton.tsx      # 导出按钮 (CSV/JSON)
│   │
│   └── shared/
│       ├── StatusBadge.tsx       # 状态徽章组件
│       ├── PriorityBadge.tsx     # 优先级标签
│       ├── EncryptedKeyField.tsx # 加密密钥输入框
│       └── ConfirmDialog.tsx     # 确认对话框
```

### 核心Hook设计

```typescript
// hooks/useMultiKeyManager.ts
export function useMultiKeyManager() {
  // 状态
  const [keys, setKeys] = useState<Map<string, ApiKey[]>>(new Map());  // providerId -> keys[]
  const [healthStatus, setHealthStatus] = useState<ProviderHealth[]>([]);
  const [failureLogs, setFailureLogs] = useState<PaginatedLogs<FailureLog>>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  // 操作方法
  const loadKeys = async (providerId?: string) => {...};
  const createKey = async (data: CreateKeyData) => {...};
  const updateKey = async (id: string, data: UpdateKeyData) => {...};
  const deleteKey = async (id: string) => {...};
  const toggleKey = async (id: string) => {...};
  const setPrimaryKey = async (id: string) => {...};

  // 监控方法
  const loadHealthStatus = async () => {...};
  const loadFailureLogs = async (filters: LogFilters) => {...};
  const acknowledgeAlert = async (alertId: string) => {...};
  const exportLogs = async (format: 'csv' | 'json', filters: LogFilters) => {...};

  return { keys, healthStatus, failureLogs, alerts, ...operations };
}
```

### UI交互流程

#### 场景1: 添加新密钥

```
用户点击"添加密钥"按钮
    ↓
弹出 AddKeyModal 弹窗
    ↓
用户输入：
  - 密钥名称 (如 "backup-key-1")
  - API Key 明文 (sk-xxxxx...)
  - 选择优先级 (自动建议下一个优先级)
  - 权重 (默认100)
  - 可选备注
    ↓
点击"保存"
    ↓
前端调用 POST /api/api-keys
    ↓
后端验证 → 加密 → 写入DB → 返回成功
    ↓
前端刷新密钥列表 → 显示新密钥卡片
    ↓
写入审计日志 (type: create, target: api_key)
```

#### 场景2: 故障自动切换（用户视角）

```
用户发送消息 → 使用 Gemini 主密钥
    ↓
主密钥返回 429 (Rate Limit)
    ↓
后端 KeyRotationService 检测到失败
    ↓
更新主密钥状态: healthy → cooled_down
    ↓
自动选择下一个可用密钥 (备用密钥 priority=2)
    ↓
使用备用密钥重新发起请求
    ↓
成功返回 → 记录调用日志 (isSuccess=true, apiKeyId=备用密钥)
    ↓
前端健康仪表盘实时更新：
  - Gemini 主密钥状态变为"冷却中"
  - 成功率微降
  - 可能触发警告提示
```

---

## 密钥切换算法逻辑

### 核心服务: KeyRotationService

```typescript
// lib/services/key-rotation.ts

interface KeySelectionResult {
  selectedKey: ApiKeyInfo;      // 选中的密钥
  fallbackChain: ApiKeyInfo[];  // 备选链 (按优先级排列)
  rotationReason: string;       // 选择原因 (primary/automatic_fallback/manual)
}

class KeyRotationService {
  private cache: Map<string, ApiKeyInfo[]> = new Map();  // providerId -> keys[]
  private cacheTTL: number = 30_000;  // 缓存30秒
  private lastCacheUpdate: Map<string, number> = new Map();

  /**
   * 核心方法：选择最佳可用密钥
   *
   * 算法流程：
   * 1. 从缓存/数据库获取该供应商的所有密钥
   * 2. 过滤出 isActive=true 的密钥
   * 3. 排除处于冷却期的密钥 (cooldown_until > now)
   * 4. 按 priority 升序排列
   * 5. 如果有 isPrimary=true 且健康的密钥，优先选择
   * 6. 否则选择 priority 最小的健康密钥
   * 7. 如果所有密钥都不可用，尝试选择最近即将结束冷却的密钥
   */
  async selectBestKey(providerId: string): Promise<KeySelectionResult> {
    const now = Date.now();
    const allKeys = await this.getKeysForProvider(providerId);

    // Step 1: 过滤可用密钥
    const availableKeys = allKeys.filter(key =>
      key.isActive &&
      (key.status === 'healthy' || key.cooldownUntil <= now)
    );

    if (availableKeys.length === 0) {
      throw new NoAvailableKeyError(providerId);
    }

    // Step 2: 排序 (priority升序)
    availableKeys.sort((a, b) => a.priority - b.priority);

    // Step 3: 选择最优密钥
    let selectedKey: ApiKeyInfo;
    const primaryKeys = availableKeys.filter(k => k.isPrimary && k.status === 'healthy');

    if (primaryKeys.length > 0) {
      // 有健康的主密钥 → 使用主密钥
      selectedKey = primaryKeys[0];
    } else {
      // 主密钥不健康 → 选择优先级最高的健康密钥
      selectedKey = availableKeys.find(k => k.status === 'healthy') ?? availableKeys[0];
    }

    // 构建备选链 (排除已选中的密钥)
    const fallbackChain = availableKeys.filter(k => k.id !== selectedKey.id);

    return {
      selectedKey,
      fallbackChain,
      rotationReason: selectedKey.isPrimary ? 'primary' : 'automatic_fallback'
    };
  }

  /**
   * 处理API调用失败
   *
   * 业务逻辑：
   * 1. 记录失败日志到 api_call_logs 表
   * 2. 更新密钥统计 (failure_count++, total_failures++)
   * 3. 判断是否需要触发冷却
   * 4. 如果连续失败 >= 阈值 (默认3次)，进入冷却期
   * 5. 冷却时间 = 基础时间 * 2^失败次数 (指数退避)
   */
  async handleFailure(
    apiKeyId: string,
    error: ApiCallError
  ): Promise<CoolDownAction> {
    const key = await this.getKeyById(apiKeyId);
    const config = this.getCooldownConfig();

    // 更新失败计数
    const newFailureCount = key.failureCount + 1;
    await this.updateKeyStats(apiKeyId, {
      failureCount: newFailureCount,
      totalFailures: key.totalFailures + 1,
      lastFailureAt: Date.now()
    });

    // 记录失败日志
    await this.logFailure(apiKeyId, error);

    // 判断是否需要冷却
    if (newFailureCount >= config.threshold) {
      // 计算冷却时间 (指数退避)
      const cooldownDuration = config.baseCooldownMs * Math.pow(2, newFailureCount - config.threshold);
      const cooldownUntil = Date.now() + Math.min(cooldownDuration, config.maxCooldownMs);

      // 进入冷却状态
      await this.setKeyCooldown(apiKeyId, cooldownUntil);

      // 触发告警
      if (config.enableAlerts) {
        await this.triggerAlert(key.providerId, 'consecutive_failures', {
          threshold: config.threshold,
          current: newFailureCount,
          cooldownUntil
        });
      }

      return {
        action: 'cooled_down',
        cooldownUntil,
        shouldRetry: true,
        nextKeyId: await this.getNextAvailableKey(key.providerId)?.id
      };
    }

    return {
      action: 'counted',
      shouldRetry: newFailureCount < config.maxRetries,
      nextKeyId: null
    };
  }

  /**
   * 处理API调用成功
   *
   * 业务逻辑：
   * 1. 重置连续失败计数 (failure_count = 0)
   * 2. 更新成功统计 (total_successes++, usage_count++)
   * 3. 记录调用日志 (如果启用详细日志)
   */
  async handleSuccess(apiKeyId: string, responseTimeMs: number): Promise<void> {
    await this.updateKeyStats(apiKeyId, {
      failureCount: 0,  // 重置连续失败计数
      totalSuccesses: (await this.getKeyById(apiKeyId)).totalSuccesses + 1,
      lastUsedAt: Date.now(),
      usageCountToday: (await this.getKeyById(apiKeyId)).usageCountToday + 1,
      usageCountTotal: (await this.getKeyById(apiKeyId)).usageCountTotal + 1
    });

    // 记录成功日志 (采样率控制，避免写入过多)
    if (Math.random() < 0.1) {  // 10%采样率
      await this.logSuccess(apiKeyId, responseTimeMs);
    }
  }

  /**
   * 定期恢复任务 (每分钟执行)
   *
   * 检查所有冷却中的密钥：
   * - 如果 cooldown_until <= now，自动恢复为 healthy 状态
   * - 发送恢复通知 (可选)
   */
  async recoverCooledDownKeys(): Promise<RecoveryReport> {
    const now = Date.now();
    const cooledKeys = await this.getAllCooledDownKeys();
    let recoveredCount = 0;

    for (const key of cooledKeys) {
      if (key.cooldownUntil <= now) {
        await this.recoverKey(key.id);
        recoveredCount++;
      }
    }

    return {
      checked: cooledKeys.length,
      recovered: recoveredCount,
      timestamp: now
    };
  }
}
```

### 密钥状态机

```
                    ┌─────────────┐
                    │   created   │ (新建)
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
              ┌────▶│   healthy   │◀────┐
              │     └──────┬──────┘     │
              │            │            │
              │  连续失败   │  成功调用   │ 冷却期结束
              │  ≥阈值     │  (重置计数) │ 或手动恢复
              │            │            │
              │            ▼            │
              │     ┌─────────────┐     │
              │     │ cooled_down │─────┘
              │     └──────┬──────┘
              │            │
              │      再次失败
              │      (延长冷却)
              │            │
              │            ▼
              │     ┌─────────────┐
              └────▶│  disabled   │ (手动禁用)
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  expired    │ (过期)
                    └─────────────┘
```

### 配置参数

```typescript
// lib/config/key-rotation-config.ts

const KEY_ROTATION_CONFIG = {
  // 冷却策略
  cooldown: {
    threshold: 3,              // 连续失败多少次触发冷却
    baseCooldownMs: 60_000,    // 基础冷却时间 (1分钟)
    maxCooldownMs: 3600_000,   // 最大冷却时间 (1小时)
    backoffFactor: 2,          // 指数退避因子
  },

  // 重试策略
  retry: {
    maxRetries: 2,             // 最大重试次数 (不含首次)
    retryDelayMs: 500,         // 重试间隔
    enableRetryOnTimeout: true,// 超时时是否重试
  },

  // 缓存策略
  cache: {
    ttlMs: 30_000,             // 密钥列表缓存时间 (30秒)
    maxSize: 100,              // 最大缓存供应商数
  },

  // 监控策略
  monitoring: {
    successLogSampleRate: 0.1, // 成功日志采样率 (10%)
    logAllFailures: true,      // 是否记录所有失败
    retentionDays: 30,         // 日志保留天数
  },

  // 告警策略
  alerts: {
    enabled: true,
    consecutiveFailureThreshold: 5,  // 连续失败告警阈值
    successRateWarningThreshold: 90, // 成功率低于此值触发警告
    successRateCriticalThreshold: 80,// 成功率低于此值触发严重告警
    alertCooldownMs: 300_000,        // 相同告警冷却时间 (5分钟)
  },

  // 恢复策略
  recovery: {
    checkIntervalMs: 60_000,   // 恢复检查间隔 (1分钟)
    autoRecover: true,         // 自动恢复冷却密钥
    probeBeforeRecover: false, // 恢复前是否探测 (可选)
  }
} as const;
```

---

## 监控告警机制

### 告警类型与规则

| 告警类型 | 触发条件 | 严重级别 | 默认动作 |
|---------|---------|---------|---------|
| `consecutive_failures` | 连续失败 ≥ 5次 | warning | 记录 + UI通知 |
| `high_failure_rate` | 1小时失败率 > 10% | warning | 记录 + UI通知 |
| `critical_failure_rate` | 1小时失败率 > 30% | critical | 记录 + 强烈UI提醒 |
| `all_keys_down` | 所有密钥都不可用 | critical | 紧急通知 + 阻止新请求 |
| `key_expiring` | 密钥将在7天内过期 | info | 提醒续期 |
| `key_expired` | 密钥已过期 | warning | 自动禁用 + 通知 |
| `rate_limit_imminent` | 用量接近配额 (90%) | warning | 提示切换密钥 |

### 告警生命周期

```
触发条件满足
    ↓
检查告警冷却期 (同一告警5分钟内不重复触发)
    ↓
创建告警记录 → 写入内存 + 数据库
    ↓
推送给前端 (SSE/WebSocket)
    ↓
前端显示通知 (Toast/Alert图标)
    ↓
用户确认告警 (ACK)
    ↓
标记为已解决 → 更新状态
```

### 健康状态计算算法

```typescript
function calculateProviderHealth(
  stats: ProviderStats,
  keys: ApiKeyInfo[]
): HealthStatus {
  const { successes24h, failures24h } = stats;
  const total = successes24h + failures24h;
  const successRate = total > 0 ? (successes24h / total) * 100 : 100;
  const activeHealthyKeys = keys.filter(k => k.isActive && k.status === 'healthy').length;
  const totalActiveKeys = keys.filter(k => k.isActive).length;

  // 规则1: 如果没有可用密钥 → critical
  if (totalActiveKeys === 0) return 'critical';

  // 规则2: 如果所有密钥都在冷却 → critical
  if (activeHealthyKeys === 0) return 'critical';

  // 规则3: 基于成功率判断
  if (successRate >= 98) return 'excellent';
  if (successRate >= 95) return 'good';
  if (successRate >= 90) return 'warning';
  return 'critical';
}
```

### 定时任务调度

```typescript
// lib/schedulers/health-monitor.ts

class HealthMonitorScheduler {
  private timers: NodeJS.Timer[] = [];

  start() {
    // 任务1: 每分钟检查并恢复冷却密钥
    this.timers.push(
      setInterval(async () => {
        await keyRotationService.recoverCooledDownKeys();
      }, config.recovery.checkIntervalMs)
    );

    // 任务2: 每5分钟统计健康状态并检查告警
    this.timers.push(
      setInterval(async () => {
        await this.checkAndTriggerAlerts();
      }, 300_000)
    );

    // 任务3: 每小时清理过期日志 (保留30天)
    this.timers.push(
      setInterval(async () => {
        await this.cleanupOldLogs(config.monitoring.retentionDays);
      }, 3_600_000)
    );

    // 任务4: 每日重置 usage_count_today
    this.timers.push(
      scheduleDailyTask('0 0 * * *', async () => {
        await this.resetDailyUsageCounts();
      })
    );
  }

  stop() {
    this.timers.forEach(clearInterval);
    this.timers = [];
  }
}
```

---

## 文件清单和依赖关系

### 新增文件清单

```
docs/backend/sql/
└── ai_roundtable_multi_key_management.sql   # 新增3张表的DDL + 迁移脚本

types/
└── api-key.ts                               # 多密钥相关类型定义

lib/
├── services/
│   ├── key-rotation.ts                       # 密钥轮换核心服务
│   ├── health-monitor.ts                     # 健康监控服务
│   └── alert-manager.ts                      # 告警管理服务
├── utils/
│   ├── key-fingerprint.ts                    # 密钥指纹生成工具
│   └── key-masking.ts                        # 密钥脱敏工具
└── schedulers/
    └── health-monitor-scheduler.ts           # 定时任务调度器

hooks/
└── useMultiKeyManager.ts                     # 多密钥管理Hook

app/api/api-keys/
├── route.ts                                  # GET(列表) / POST(创建)
├── [id]/
│   └── route.ts                              # GET(详情) / PUT(更新) / DELETE(删除)
├── [id]/
│   ├── toggle/
│   │   └── route.ts                          # POST 切换启用状态
│   └── set-primary/
│       └── route.ts                          # POST 设为主密钥
├── provider/
│   └── [providerId]/
│       └── route.ts                          # GET 获取某供应商的所有密钥
├── failure-logs/
│   └── route.ts                              # GET(查询) / DELETE(清理)
├── health-status/
│   └── route.ts                              # GET 健康状态汇总
├── alerts/
│   ├── route.ts                              # GET 告警列表
│   └── [id]/
│       └── acknowledge/
│           └── route.ts                      # POST 确认告警
└── stats/
    └── route.ts                              # GET 统计数据

components/settings/
├── MultiKeyClient.tsx                         # 客户端容器组件
├── MultiKeyProviderCard.tsx                   # 供应商密钥卡片
├── AddKeyModal.tsx                            # 添加密钥弹窗
├── KeyItem.tsx                                # 单个密钥项
├── KeyPriorityEditor.tsx                      # 优先级编辑器
├── KeyStatusBar.tsx                           # 密钥状态指示条
├── HealthDashboard.tsx                        # 健康仪表盘
├── ProviderHealthCard.tsx                     # 供应商健康卡片
├── SuccessRateChart.tsx                       # 成功率图表
├── ResponseTimeChart.tsx                      # 响应时间图表
├── ErrorDistributionPie.tsx                   # 错误分布饼图
├── AlertList.tsx                              # 告警列表
├── FailureLogViewer.tsx                       # 日志查看器
├── LogFilters.tsx                             # 日志筛选器
├── LogTable.tsx                               # 日志表格
├── LogDetailModal.tsx                         # 日志详情弹窗
├── ExportButton.tsx                           # 导出按钮
└── shared/
    ├── StatusBadge.tsx                        # 状态徽章
    ├── PriorityBadge.tsx                      # 优先级标签
    ├── EncryptedKeyField.tsx                  # 加密密钥输入框
    └── ConfirmDialog.tsx                      # 确认对话框

app/settings/api-keys/
└── page.tsx                                   # 重构后的密钥管理页面
```

### 修改文件清单

```
types/chat.ts                                  # 扩展 ModelProvider 类型 (可选)
types/provider.ts                              # 新增 MultiKeyProviderConfig 接口
lib/db.ts                                      # 新增多密钥相关API客户端方法
lib/mysql.ts                                   # (可能优化连接池配置)
constants.ts                                   # 新增密钥轮换相关常量
contexts/ChatContext.tsx                        # 集成密钥选择逻辑 (可选)
hooks/useStreamingChat.ts                      # 调用时使用 KeyRotationService
app/api/chat/route.ts                          # 集成密钥轮换 + 失败处理
app/api/validate/route.ts                      # 验证时指定使用哪个密钥
app/settings/layout.tsx                        # 新增导航项 (健康仪表盘)
package.json                                   # 新增依赖 (recharts, node-cron等)
```

### 新增依赖

```json
{
  "dependencies": {
    "recharts": "^2.12.0",           // 图表库 (健康仪表盘)
    "node-cron": "^3.0.3",           // 定时任务调度
    "uuid": "^9.0.0"                 // UUID生成 (已有可能)
  },
  "devDependencies": {
    "@types/node-cron": "^3.0.11",   // 类型定义
    "@types/uuid": "^9.0.0"          // 类型定义
  }
}
```

### 文件依赖关系图

```
阶段一：基础搭建 (预计16小时)
├─ docs/backend/sql/ai_roundtable_multi_key_management.sql
│  └─ (独立，无依赖)
├─ types/api-key.ts
│  └─ types/provider.ts (扩展接口)
├─ lib/utils/key-fingerprint.ts
│  └─ lib/crypto.ts (复用加密函数)
├─ lib/utils/key-masking.ts
│  └─ (独立)
└─ lib/db.ts (新增方法)
   └─ (独立)

阶段二：核心服务 (预计20小时)
├─ lib/services/key-rotation.ts
│  ├─ types/api-key.ts
│  ├─ lib/mysql.ts (数据库操作)
│  ├─ lib/utils/key-fingerprint.ts
│  └─ lib/utils/key-masking.ts
├─ lib/services/health-monitor.ts
│  ├─ lib/services/key-rotation.ts
│  └─ (独立统计逻辑)
├─ lib/services/alert-manager.ts
│  ├─ lib/services/health-monitor.ts
│  └─ (独立告警逻辑)
└─ lib/schedulers/health-monitor-scheduler.ts
   ├─ lib/services/key-rotation.ts
   ├─ lib/services/health-monitor.ts
   └─ lib/services/alert-manager.ts

阶段三：API路由 (预计14小时)
├─ app/api/api-keys/route.ts
│  ├─ lib/services/key-rotation.ts
│  └─ lib/utils/key-fingerprint.ts
├─ app/api/api-keys/[id]/route.ts
│  └─ app/api/api-keys/route.ts
├─ app/api/api-keys/[id]/toggle/route.ts
│  └─ app/api/api-keys/[id]/route.ts
├─ app/api/api-keys/[id]/set-primary/route.ts
│  └─ app/api/api-keys/[id]/route.ts
├─ app/api/api-keys/failure-logs/route.ts
│  └─ lib/services/health-monitor.ts
├─ app/api/api-keys/health-status/route.ts
│  ├─ lib/services/health-monitor.ts
│  └─ lib/services/alert-manager.ts
├─ app/api/api-keys/alerts/route.ts
│  └─ lib/services/alert-manager.ts
└─ app/api/api-keys/stats/route.ts
   └─ lib/services/health-monitor.ts

阶段四：前端组件 (预计18小时)
├─ hooks/useMultiKeyManager.ts
│  └─ lib/db.ts (API客户端)
├─ components/settings/MultiKeyClient.tsx
│  ├─ hooks/useMultiKeyManager.ts
│  └─ components/settings/MultiKeyProviderCard.tsx
├─ components/settings/MultiKeyProviderCard.tsx
│  ├─ components/settings/KeyItem.tsx
│  ├─ components/settings/AddKeyModal.tsx
│  ├─ components/settings/KeyPriorityEditor.tsx
│  └─ components/settings/KeyStatusBar.tsx
├─ components/settings/HealthDashboard.tsx
│  ├─ components/settings/ProviderHealthCard.tsx
│  ├─ components/settings/SuccessRateChart.tsx
│  ├─ components/settings/ResponseTimeChart.tsx
│  └─ components/settings/ErrorDistributionPie.tsx
├─ components/settings/FailureLogViewer.tsx
│  ├─ components/settings/LogFilters.tsx
│  ├─ components/settings/LogTable.tsx
│  └─ components/settings/LogDetailModal.tsx
└─ app/settings/api-keys/page.tsx
   └─ components/settings/MultiKeyClient.tsx

阶段五：集成与测试 (预计12小时)
├─ app/api/chat/route.ts (集成密钥轮换)
│  └─ lib/services/key-rotation.ts
├─ app/api/validate/route.ts (集成多密钥验证)
│  └─ lib/services/key-rotation.ts
└─ 集成测试 + 性能测试 + 文档
```

---

## 时间规划

### 总工期：6个工作日（约80小时）

#### Day 1: 数据库设计与基础工具 (8小时)

**上午 (4小时)**:
- [ ] 编写 `ai_roundtable_multi_key_management.sql` DDL脚本
- [ ] 在测试数据库执行建表语句并验证
- [ ] 编写数据迁移脚本（从 `provider_configs.api_key` 迁移）
- [ ] 测试迁移数据的正确性和完整性

**下午 (4小时)**:
- [ ] 创建 `types/api-key.ts` 类型定义文件
- [ ] 实现 `lib/utils/key-fingerprint.ts` 密钥指纹工具
- [ ] 实现 `lib/utils/key-masking.ts` 密钥脱敏工具
- [ ] 在 `lib/db.ts` 中新增多密钥相关的API客户端方法
- [ ] 编写单元测试覆盖工具函数

**验收标准**:
- ✅ 3张新表创建成功，字段完整
- ✅ 外键约束正确建立
- ✅ 迁移脚本能将现有数据正确导入
- ✅ 工具函数单元测试全部通过

---

#### Day 2: 核心服务开发 (8小时)

**上午 (4小时)**:
- [ ] 实现 `KeyRotationService` 核心类
  - [ ] `selectBestKey()` 密钥选择算法
  - [ ] `handleFailure()` 失败处理逻辑
  - [ ] `handleSuccess()` 成功处理逻辑
  - [ ] 缓存机制 (Map + TTL)
- [ ] 编写密钥选择算法的单元测试
  - [ ] 测试正常情况（主密钥可用）
  - [ ] 测试自动回退（主密钥冷却，选择备用）
  - [ ] 测试无可用密钥异常
  - [ ] 测试缓存命中和过期

**下午 (4小时)**:
- [ ] 实现 `HealthMonitorService` 健康监控服务
  - [ ] `calculateProviderHealth()` 健康状态计算
  - [ ] `aggregateStats24h()` 24小时统计聚合
  - [ ] `getFailureDistribution()` 错误分布分析
- [ ] 实现 `AlertManager` 告警管理服务
  - [ ] `checkAndTriggerAlerts()` 告警检查
  - [ ] `createAlert()` 创建告警
  - [ ] `acknowledgeAlert()` 确认告警
  - [ ] 告警去重和冷却逻辑
- [ ] 编写服务和告警管理的单元测试

**验收标准**:
- ✅ 密钥选择算法在各种边界情况下表现正确
- ✅ 失败处理能正确触发冷却机制
- ✅ 健康状态计算符合预期
- ✅ 告警触发和去重逻辑正确
- ✅ 单元测试覆盖率 > 85%

---

#### Day 3: API路由开发 (8小时)

**全天**:
- [ ] 实现 `/api/api-keys` CRUD 路由 (GET/POST)
  - [ ] 列表查询（支持筛选、分页）
  - [ ] 创建密钥（加密存储+去重检查）
- [ ] 实现 `/api/api-keys/[id]` 路由 (GET/PUT/DELETE)
  - [ ] 获取详情（返回脱敏信息）
  - [ ] 更新属性（不允许直接更新密钥值）
  - [ ] 删除密钥（软删除或硬删除）
- [ ] 实现 `/api/api-keys/[id]/toggle` 路由
  - [ ] 快速切换启用/禁用
  - [ ] 审计日志记录
- [ ] 实现 `/api/api-keys/[id]/set-primary` 路由
  - [ ] 事务操作（原子性保证）
  - [ ] 优先级自动调整
- [ ] 实现 `/api/api-keys/failure-logs` 路由
  - [ ] 高级筛选（供应商/类型/时间范围）
  - [ ] 排序和分页
  - [ ] 统计摘要聚合
- [ ] 实现 `/api/api-keys/health-status` 路由
  - [ ] 供应商健康状态汇总
  - [ ] 实时统计数据
- [ ] 实现 `/api/api-keys/alerts` 路由
  - [ ] 告警列表查询
  - [ ] 告警确认接口
- [ ] 使用 Postman/curl 进行API接口测试

**验收标准**:
- ✅ 所有API端点正常响应
- ✅ 输入验证和错误处理完善
- ✅ 敏感信息正确加密和脱敏
- ✅ 审计日志完整记录
- ✅ API响应时间符合预期（见接口文档）

---

#### Day 4: 前端组件开发（上）(8小时)

**上午 (4小时)**:
- [ ] 实现 `useMultiKeyManager` Hook
  - [ ] 状态管理（keys, healthStatus, logs, alerts）
  - [ ] CRUD操作方法封装
  - [ ] 错误处理和loading状态
- [ ] 实现 `MultiKeyClient` 容器组件
  - [ ] Tab切换（密钥管理/健康仪表盘/日志）
  - [ ] 数据加载和缓存
- [ ] 实现 `MultiKeyProviderCard` 供应商卡片
  - [ ] 显示供应商名称和概览
  - [ ] 密钥列表展示
  - [ ] 添加密钥按钮

**下午 (4小时)**:
- [ ] 实现 `KeyItem` 单个密钥项组件
  - [ ] 密钥名称和脱敏显示
  - [ ] 优先级和权重显示
  - [ ] 状态指示器（健康/冷却/禁用）
  - [ ] 编辑/删除/切换操作按钮
- [ ] 实现 `AddKeyModal` 添加密钥弹窗
  - [ ] 表单验证
  - [ ] 密钥强度提示
  - [ ] 优先级自动建议
- [ ] 实现 `KeyPriorityEditor` 优先级编辑器
  - [ ] 拖拽排序 (可选)
  - [ ] 手动调整优先级
  - [ ] 设置主密钥
- [ ] 实现 `KeyStatusBar` 状态指示条
  - [ ] 颜色编码 (绿色=健康, 黄色=冷却, 红色=禁用)
  - [ ] 进度条动画
  - [ ] Tooltip提示详细信息

**验收标准**:
- ✅ 密钥管理界面功能完整
- ✅ UI风格与现有设置页面一致
- ✅ 表单验证和错误提示友好
- ✅ 响应式布局适配良好

---

#### Day 5: 前端组件开发（下）(8小时)

**上午 (4小时)**:
- [ ] 实现 `HealthDashboard` 健康仪表盘
  - [ ] 整体健康状态概览卡片
  - [ ] 供应商健康状态网格
- [ ] 实现 `ProviderHealthCard` 供应商健康卡片
  - [ ] 供应商名称和状态图标
  - [ ] 成功率百分比环形图
  - [ ] 关键指标数字（请求数/成功数/失败数/平均响应时间）
  - [ ] 最近失败时间戳
- [ ] 实现 `SuccessRateChart` 成功率趋势图
  - [ ] 使用 Recharts 折线图
  - [ ] X轴: 时间 (过去24小时按小时聚合)
  - [ ] Y轴: 成功率百分比
  - [ ] 鼠标悬停显示详细数据
- [ ] 实现 `ResponseTimeChart` 响应时间分布图
  - [ ] 使用 Recharts 柱状图
  - [ ] X轴: 供应商
  - [ ] Y轴: 平均响应时间 (ms)
  - [ ] 颜色编码 (绿色<1s, 黄色1-3s, 红色>3s)

**下午 (4小时)**:
- [ ] 实现 `ErrorDistributionPie` 错误分布饼图
  - [ ] 使用 Recharts 饼图
  - [ ] 图例和百分比标签
  - [ ] 点击筛选功能
- [ ] 实现 `AlertList` 告警列表
  - [ ] 告警严重级别图标
  - [ ] 告警消息和时间
  - [ ] 确认按钮
  - [ ] 实时更新 (轮询/SSE)
- [ ] 实现 `FailureLogViewer` 日志查看器
  - [ ] `LogFilters` 筛选器栏
  - [ ] `LogTable` 日志表格 (可排序列)
  - [ ] 分页控件
  - [ ] `LogDetailModal` 详情弹窗
  - [ ] `ExportButton` 导出功能 (CSV/JSON)

**验收标准**:
- ✅ 仪表盘数据展示准确
- ✅ 图表渲染流畅无卡顿
- ✅ 日志筛选和分页功能正常
- ✅ 导出功能输出格式正确

---

#### Day 6: 集成、测试与文档 (8小时)

**上午 (4小时)**:
- [ ] 集成密钥轮换到 `/api/chat` 对话接口
  - [ ] 修改 `handleGemini()` 使用 `KeyRotationService.selectBestKey()`
  - [ ] 修改 `handleOpenAICompatible()` 同上
  - [ ] 修改 `handleCustomOpenAICompatible()` 同上
  - [ ] 成功/失败回调接入 `handleSuccess/handleFailure`
- [ ] 集成到 `/api/validate` 验证接口
  - [ ] 支持指定密钥ID进行验证
  - [ ] 验证结果影响密钥状态
- [ ] 启动定时任务调度器
  - [ ] 在 Next.js 启动时初始化 `HealthMonitorScheduler`
  - [ ] 配置优雅关闭 (清理定时器)
- [ ] 端到端测试
  - [ ] 添加多个密钥并设置不同优先级
  - [ ] 模拟API失败观察自动切换
  - [ ] 验证冷却和恢复机制
  - [ ] 检查仪表盘数据准确性

**下午 (4小时)**:
- [ ] 性能测试
  - [ ] 压测密钥选择算法 (<10ms)
  - [ ] 压测API端点 (符合预期响应时间)
  - [ ] 检查内存泄漏 (长时间运行)
- [ ] 安全审查
  - [ ] 确保密钥全程加密传输和存储
  - [ ] 检查SQL注入防护
  - [ ] 验证审计日志完整性
- [ ] 文档更新
  - [ ] 更新 DATA_PERSISTENCE_LOGIC.md (新增3张表说明)
  - [ ] 更新 PROXY_AND_CUSTOM_PROVIDER_PLAN.md (新增集成点)
  - [ ] 编写使用指南和FAQ
- [ ] Code Review 和 Bug修复

**验收标准**:
- ✅ 对话接口正确使用密钥轮换
- ✅ 故障自动切换无感知（<500ms）
- ✅ 定时任务正常运行
- ✅ 端到端场景测试通过
- ✅ 性能满足要求
- ✅ 安全审计无高危问题
- ✅ 文档完整更新

---

## 风险分析与应对

### 高风险项

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|---------|
| **密钥加密性能瓶颈** | API响应变慢 | 中 | 使用异步加密 + 结果缓存；考虑硬件加速 |
| **数据库锁竞争** | 高并发时性能下降 | 中 | 优化事务粒度；使用乐观锁替代悲观锁 |
| **缓存一致性** | 密钥更新后未及时生效 | 低 | 设置合理TTL(30s)；提供手动刷新接口 |
| **定时任务可靠性** | 进程重启导致任务丢失 | 中 | 使用外部调度器(如node-cron持久化)；启动时恢复 |
| **日志数据量爆炸** | 磁盘空间不足 | 低 | 实施分区表 + 定期归档 + 采样记录 |

### 中风险项

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|---------|
| **前端图表性能** | 大数据量渲染卡顿 | 中 | 数据聚合后传给前端；虚拟滚动 |
| **复杂度失控** | 开发周期延长 | 中 | 严格遵循MVP原则；P2功能延后 |
| **向后兼容性** | 现有功能受影响 | 低 | 渐进式迁移；保留原有api_key字段作为fallback |

---

## 测试计划

### 单元测试

| 模块 | 测试重点 | 覆盖率目标 |
|------|---------|-----------|
| `key-fingerprint.ts` | 指纹生成唯一性、一致性 | 100% |
| `key-masking.ts` | 脱敏格式正确性 | 100% |
| `KeyRotationService` | 密钥选择算法、失败处理、冷却机制 | 90% |
| `HealthMonitorService` | 健康状态计算、统计聚合 | 85% |
| `AlertManager` | 告警触发、去重、确认 | 85% |

### 集成测试

| 场景 | 步骤 | 预期结果 |
|------|------|---------|
| **完整密钥生命周期** | 创建→使用→失败→冷却→恢复→删除 | 状态转换正确，审计日志完整 |
| **故障自动切换** | 主密钥连续失败3次→第4次请求 | 自动切换到备用密钥，无服务中断 |
| **多供应商隔离** | Gemini密钥冷却不影响DeepSeek | 各供应商密钥独立管理 |
| **并发请求** | 10个同时请求同一供应商 | 密钥选择均匀分布（按权重） |
| **数据持久化** | 重启服务后 | 密钥配置和统计数据保留 |

### 性能测试

| 指标 | 目标值 | 测试方法 |
|------|--------|---------|
| 密钥选择延迟 | <10ms | 循环调用1000次取平均 |
| 创建密钥API | <300ms (含加密) | Postman计时 |
| 健康状态查询 | <800ms (含聚合计算) | 包含5个供应商数据 |
| 故障切换延迟 | <500ms | 模拟失败+测量切换时间 |
| 日志查询 (1000条) | <500ms | 带筛选条件的查询 |

---

## 附录

### A. 现有架构参考要点

从参考文档提取的关键信息：

**DATA_PERSISTENCE_LOGIC.md**:
- 使用 MySQL + `mysql2` 连接池
- Next.js API Routes 作为中间层
- TypeScript camelCase ↔ MySQL snake_case 双向转换
- 现有5张表：conversations, messages, provider_configs, proxy_configs, custom_providers
- [`lib/crypto.ts`](file:///d:/react_code/ai-roundtable/lib/crypto.ts) 已实现 AES-256-GCM 加密

**PROXY_AND_CUSTOM_PROVIDER_PLAN.md**:
- 代理转发使用 undici `dispatcher` (非传统agent)
- 自定义供应商以 `custom_` 前缀标识
- 供应商配置支持代理独立开关
- 前端使用 React + Tailwind CSS，风格统一

### B. 与现有系统的集成点

1. **provider_configs 表**: 保留原有 `api_key` 字段作为向后兼容，但新代码优先读写 `api_keys` 表
2. **/api/chat 路由**: 在调用AI供应商前，先通过 `KeyRotationService` 选择最佳密钥
3. **/api/validate 路由**: 支持传入 `apiKeyId` 参数验证指定密钥
4. **代理系统**: 密钥选择后，仍需应用对应的代理配置
5. **前端设置页面**: 重构 `/settings/api-keys` 页面，增加Tab切换到新功能

### C. 后续优化方向 (Phase 2)

- [ ] 分布式部署支持 (Redis缓存替代内存缓存)
- [ ] 密钥自动轮转 (定期更换密钥)
- [ ] 用量配额预测 (基于历史数据预测何时达限)
- [ ] Webhook通知 (钉钉/企微/Slack集成)
- [ ] 多租户支持 (团队级密钥隔离)
- [ ] 密钥访问权限控制 (RBAC)

---

## 总结

本计划提供了一个**完整、可执行、分阶段**的多模型供应商API密钥管理系统实施方案。

**核心亮点**:

1. **企业级安全性**: AES-256-GCM加密 + 审计日志 + 完整操作追踪
2. **高可用保障**: 智能故障切换 + 冷却恢复机制 + 多密钥冗余
3. **实时监控**: 健康状态仪表盘 + 失败日志分析 + 主动告警
4. **无缝集成**: 与现有架构完美融合，向后兼容
5. **可扩展设计**: 清晰的模块划分，便于未来功能扩展

**预期交付成果**:
- 3张新数据库表 + 迁移脚本
- 13个API端点 (完整CRUD + 监控)
- 20+个React组件 (管理界面 + 仪表盘 + 日志查看器)
- 核心服务层 (密钥轮换 + 健康监控 + 告警管理)
- 完善的测试套件和文档

**总工期**: 6个工作日 (约80小时)

**建议下一步**: 立即开始Day 1的数据库设计和基础工具开发。

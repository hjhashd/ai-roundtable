# 多模型供应商API密钥管理系统 - 功能规格说明书

> **版本**: 1.0 (精简版)
> **用途**: 新窗口AI生成代码时的参考文档
> **基于项目**: ai-roundtable v3.0 (MySQL + Next.js + React)

---

## 一、系统概述

### 1.1 需求背景

当前系统采用**单密钥模式**管理各AI供应商API配置，存在以下痛点：
- 单点故障风险：主密钥失效时服务完全中断
- 缺乏负载均衡：无法在多个密钥间分配请求
- 故障追踪困难：缺乏详细的错误日志和统计分析
- 监控能力不足：无法实时查看健康状态和可用性趋势

### 1.2 核心目标

| 目标 | 说明 |
|------|------|
| 多密钥池 | 每个供应商支持主密钥 + N个备用密钥 |
| 智能切换 | 主密钥失效自动切换到备用密钥（<500ms延迟） |
| 实时监控 | 健康状态仪表盘、失败率统计、告警通知 |
| 审计追踪 | 完整的操作日志和调用失败记录 |
| 安全加密 | AES-256-GCM加密存储所有API密钥 |

---

## 二、数据库设计（3张新表）

### 表6: api_keys（多密钥存储）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) PK | UUID |
| provider_id | VARCHAR(50) | 关联供应商ID |
| provider_type | VARCHAR(20) | predefined / custom |
| key_name | VARCHAR(100) | 密钥名称（用户自定义） |
| encrypted_key | TEXT | AES-256-GCM加密后的密钥 |
| key_fingerprint | VARCHAR(64) | SHA-256指纹（去重用） |
| mask_display | VARCHAR(20) | 脱敏显示（sk-****abcd） |
| priority | INT | 优先级（数值越小越优先，主密钥=1） |
| weight | INT | 负载权重（默认100等权） |
| is_active | TINYINT(1) | 是否启用 |
| is_primary | TINYINT(1) | 是否为主密钥（每供应商仅1个） |
| status | VARCHAR(20) | healthy / cooled_down / disabled / expired / rate_limited |
| failure_count | INT | 连续失败次数 |
| last_failure_at | BIGINT | 最后失败时间戳（毫秒） |
| cooldown_until | BIGINT | 冷却结束时间戳（毫秒） |
| total_failures | INT | 累计失败次数 |
| total_successes | INT | 累计成功次数 |
| usage_count_today | INT | 今日使用次数 |
| expires_at | BIGINT | 过期时间（NULL=永不过期） |

### 表7: api_call_logs（调用日志）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) PK | UUID |
| api_key_id | VARCHAR(36) FK | 使用的密钥ID |
| provider_id | VARCHAR(50) | 供应商ID |
| conversation_id | VARCHAR(36) | 会话ID（可选） |
| request_model | VARCHAR(100) | 请求的模型ID |
| request_url | VARCHAR(500) | 请求URL（脱敏） |
| response_status | INT | HTTP状态码 |
| response_time_ms | INT | 响应时间（毫秒） |
| error_code | VARCHAR(50) | 错误码 |
| error_message | TEXT | 错误消息 |
| error_type | VARCHAR(30) | network / auth / rate_limit / server_error / timeout |
| is_success | TINYINT(1) | 是否成功 |

### 表8: audit_logs（审计日志）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | VARCHAR(36) PK | UUID |
| action | VARCHAR(50) | create / update / delete / toggle / test |
| target_type | VARCHAR(30) | api_key / provider_config / system |
| target_id | VARCHAR(50) | 目标对象ID |
| operator | VARCHAR(50) | 操作者（system/user） |
| old_value | JSON | 变更前值（已脱敏） |
| new_value | JSON | 变更后值（已脱敏） |
| result | VARCHAR(20) | success / failed / partial |

---

## 三、核心算法逻辑

### 3.1 密钥选择算法 (KeyRotationService)

**输入**: providerId（供应商ID）
**输出**: 选中的密钥 + 备选链

**流程**:
1. 从缓存/DB获取该供应商的所有密钥
2. 过滤条件：isActive=true 且 不在冷却期（cooldown_until > now）
3. 按 priority 升序排列
4. 选择逻辑：
   - 有健康的主密钥 → 使用主密钥
   - 主密钥不健康 → 选择优先级最高的健康密钥
   - 所有密钥不可用 → 抛出异常
5. 构建备选链（排除已选中的密钥）

**性能目标**: <10ms选择延迟

### 3.2 失败处理与冷却机制

**触发条件**: 连续失败 >= 阈值（默认3次）

**冷却时间计算**:
```
cooldownDuration = baseCooldownMs(60s) × 2^(failureCount - threshold)
最大冷却时间 = 3600000ms (1小时)
```

**状态转换**:
```
healthy ──[连续失败≥阈值]──▶ cooled_down ──[冷却到期]──▶ healthy
cooled_down ──[再次失败]──▶ cooled_down (延长冷却)
cooled_down ──[手动禁用]──▶ disabled
```

### 3.3 健康状态计算规则

| 成功率 | 健康状态 | 颜色编码 |
|--------|---------|---------|
| ≥98% | excellent | 🟢 绿色 |
| ≥95% | good | 🔵 蓝色 |
| ≥90% | warning | 🟡 黄色 |
| <90% | critical | 🔴 红色 |

**附加规则**:
- 无可用密钥 → critical
- 所有密钥在冷却 → critical

---

## 四、告警机制

### 4.1 告警类型（7种）

| 告警类型 | 触发条件 | 严重级别 | 默认动作 |
|---------|---------|---------|---------|
| consecutive_failures | 连续失败≥5次 | warning | UI通知 |
| high_failure_rate | 1h失败率>10% | warning | UI通知 |
| critical_failure_rate | 1h失败率>30% | critical | 强烈提醒 |
| all_keys_down | 所有密钥不可用 | critical | 阻止新请求 |
| key_expiring | 7天内过期 | info | 提示续期 |
| key_expired | 已过期 | warning | 自动禁用 |
| rate_limit_imminent | 用量达90%配额 | warning | 提示切换 |

### 4.2 告警去重

同一类型的告警在 **5分钟内不重复触发**

---

## 五、API路由设计（13个端点）

### 密钥管理（8个）
| 方法 | 路由 | 功能 |
|------|------|------|
| GET | `/api/api-keys` | 获取密钥列表（支持筛选） |
| POST | `/api/api-keys` | 创建新密钥（自动加密+去重检查） |
| GET | `/api/api-keys/[id]` | 获取单个密钥详情 |
| PUT | `/api/api-keys/[id]` | 更新属性（不允许直接更新密钥值） |
| DELETE | `/api/api-keys/[id]` | 删除密钥 |
| POST | `/api/api-keys/[id]/toggle` | 快速切换启用/禁用 |
| POST | `/api/api-keys/[id]/set-primary` | 设为主密钥（事务操作） |
| GET | `/api/api-keys/provider/[providerId]` | 获取某供应商所有密钥 |

### 监控功能（5个）
| 方法 | 路由 | 功能 |
|------|------|------|
| GET | `/api/api-keys/failure-logs` | 失败日志查询（高级筛选+分页+统计摘要） |
| DELETE | `/api/api-keys/failure-logs` | 清理历史日志 |
| GET | `/api/api-keys/health-status` | 健康状态汇总（仪表盘数据源） |
| GET | `/api/api-keys/alerts` | 活跃告警列表 |
| POST | `/api/api-keys/alerts/[id]/acknowledge` | 确认告警 |

---

## 六、前端组件结构

### 页面布局
```
/settings/api-keys (重构现有页面)
├── Tab 1: 密钥管理 (MultiKeyClient)
│   ├── MultiKeyProviderCard (按供应商分组)
│   │   ├── KeyItem (单密钥项：名称/脱敏显示/状态/操作按钮)
│   │   ├── AddKeyModal (添加弹窗：表单验证+强度提示)
│   │   └── KeyPriorityEditor (优先级排序/设为主密钥)
│
├── Tab 2: 健康仪表盘 (HealthDashboard)
│   ├── ProviderHealthCard (供应商卡片：成功率/响应时间/状态)
│   ├── SuccessRateChart (折线图：24h趋势)
│   ├── ResponseTimeChart (柱状图：各供应商对比)
│   ├── ErrorDistributionPie (饼图：错误类型分布)
│   └── AlertList (告警列表+确认按钮)
│
└── Tab 3: 失败日志 (FailureLogViewer)
    ├── LogFilters (筛选器：供应商/错误类型/时间范围)
    ├── LogTable (可排序列+分页)
    ├── LogDetailModal (详情弹窗)
    └── ExportButton (CSV/JSON导出)
```

---

## 七、配置参数

```typescript
// lib/config/key-rotation-config.ts (参考值)
const CONFIG = {
  cooldown: {
    threshold: 3,              // 连续失败触发冷却的次数
    baseCooldownMs: 60_000,    // 基础冷却时间 (1分钟)
    maxCooldownMs: 3600_000,   // 最大冷却时间 (1小时)
    backoffFactor: 2           // 指数退避因子
  },
  retry: {
    maxRetries: 2,             // 最大重试次数
    retryDelayMs: 500          // 重试间隔
  },
  cache: {
    ttlMs: 30_000             // 密钥列表缓存时间 (30秒)
  },
  alerts: {
    consecutiveFailureThreshold: 5,
    successRateWarningThreshold: 90,
    successRateCriticalThreshold: 80,
    alertCooldownMs: 300_000   // 相同告警冷却时间 (5分钟)
  }
}
```

---

## 八、集成点（与现有系统的对接）

### 8.1 对接 /api/chat 接口

**修改位置**: `app/api/chat/route.ts`

**改动点**:
1. 在 `handleGemini()` / `handleOpenAICompatible()` 中
2. 调用前：通过 `KeyRotationService.selectBestKey(providerId)` 获取最佳密钥
3. 调用后：
   - 成功 → `handleSuccess(apiKeyId, responseTimeMs)` 重置失败计数
   - 失败 → `handleFailure(apiKeyId, error)` 更新统计+判断是否冷却

### 8.2 向后兼容策略

- 保留 `provider_configs.api_key` 字段作为 fallback
- 如果 `api_keys` 表无数据，仍从原字段读取
- 迁移脚本将现有密钥导入新表

---

## 九、文件清单（新增）

### 数据库
- `docs/backend/sql/ai_roundtable_multi_key_management.sql` ✅ 已创建

### 类型定义
- `types/api-key.ts` ✅ 已创建

### 工具函数
- `lib/utils/key-fingerprint.ts` ✅ 已创建 (SHA-256指纹)
- `lib/utils/key-masking.ts` ✅ 已创建 (密钥脱敏)

### API客户端
- `lib/db.ts` ✅ 已更新 (新增15个方法)

### 核心服务（待实现）
- `lib/services/key-rotation.ts` - 密钥轮换服务
- `lib/services/health-monitor.ts` - 健康监控服务
- `lib/services/alert-manager.ts` - 告警管理服务

### API路由（待实现）
- `app/api/api-keys/route.ts` - 列表/创建
- `app/api/api-keys/[id]/route.ts` - 详情/更新/删除
- `app/api/api-keys/[id]/toggle/route.ts` - 切换状态
- `app/api/api-keys/[id]/set-primary/route.ts` - 设为主密钥
- `app/api/api-keys/failure-logs/route.ts` - 日志查询
- `app/api/api-keys/health-status/route.ts` - 健康状态
- `app/api/api-keys/alerts/route.ts` - 告警列表

### 前端组件（待实现）
- `hooks/useMultiKeyManager.ts` - 状态管理Hook
- `components/settings/MultiKeyClient.tsx` - 容器组件
- `components/settings/MultiKeyProviderCard.tsx` - 供应商卡片
- `components/settings/AddKeyModal.tsx` - 添加弹窗
- `components/settings/HealthDashboard.tsx` - 仪表盘
- `components/settings/FailureLogViewer.tsx` - 日志查看器

---

## 十、性能指标要求

| 指标 | 目标值 | 测试方法 |
|------|--------|---------|
| 密钥选择延迟 | <10ms | 循环1000次取平均 |
| 创建密钥API | <300ms (含加密) | Postman计时 |
| 健康状态查询 | <800ms (含聚合) | 5个供应商数据 |
| 故障切换延迟 | <500ms | 模拟失败测量 |
| 日志查询(1000条) | <500ms | 带筛选条件 |

---

## 十一、安全规范

| 要求 | 实现 |
|------|------|
| 密钥加密存储 | AES-256-GCM (复用 lib/crypto.ts) |
| 密钥去重 | SHA-256指纹检测 |
| 敏感信息脱敏 | 前端只展示 sk-****abcd 格式 |
| SQL注入防护 | 参数化查询 |
| 审计追踪 | 所有敏感操作记录日志 |
| 传输安全 | HTTPS (生产环境) |

---

## 附录：参考文档索引

- [DATA_PERSISTENCE_LOGIC.md](./system/DATA_PERSISTENCE_LOGIC.md) - 数据持久化规范
- [PROXY_AND_CUSTOM_PROVIDER_PLAN.md](./PROXY_AND_CUSTOM_PROVIDER_PLAN.md) - 代理与自定义供应商方案
- [AI_SERVICE_INTEGRATION_PLAN.md](./AI_SERVICE_INTEGRATION_PLAN.md) - AI服务商接入方案

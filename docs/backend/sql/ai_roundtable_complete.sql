-- ============================================================
-- AI Roundtable 完整数据库初始化脚本
-- 版本: 5.0 (整合 v1.0 → v4.0 所有功能)
-- 日期: 2026-05-02
--
-- 包含内容:
--   ✅ v1.0: 基础表 (conversations, messages, provider_configs)
--   ✅ v1.1: 思考内容字段扩展 (messages.thinking_content)
--   ✅ v3.0: 代理 + 自定义供应商 (proxy_configs, custom_providers)
--   ✅ v4.0: 多密钥管理 (api_keys, api_call_logs, audit_logs, api_alerts)
--
-- 执行方式:
--   mysql -u root -p < ai_roundtable_complete.sql
--
-- 兼容性: MySQL 5.7+ / 8.0+
-- 存储引擎: InnoDB (支持事务和外键)
-- 字符集: utf8mb4 (支持 emoji 和特殊字符)
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- 第一部分: 数据库创建与基础表 (v1.0)
-- ============================================================

CREATE DATABASE IF NOT EXISTS `ai_roundtable`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `ai_roundtable`;

-- -----------------------------------------------------------
-- 表 1: conversations (会话表)
-- 存储每一次多模型圆桌讨论的会话元数据
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `conversations` (
  `id`            VARCHAR(36)     NOT NULL COMMENT '会话唯一标识',
  `title`         VARCHAR(200)    NOT NULL DEFAULT 'New Discussion' COMMENT '会话标题',
  `created_at`    BIGINT          NOT NULL COMMENT '创建时间戳(毫秒)',
  `updated_at`    BIGINT          NOT NULL COMMENT '最后更新时间戳(毫秒)',
  `selected_models` JSON          NOT NULL COMMENT '选中的模型ID列表',
  `current_round` INT             NOT NULL DEFAULT 0 COMMENT '当前轮次',
  `status`        VARCHAR(20)     NOT NULL DEFAULT 'idle' COMMENT '会话状态: idle/discussing/waiting_for_user',
  PRIMARY KEY (`id`),
  INDEX `idx_updated_at` (`updated_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI圆桌会话表';

-- -----------------------------------------------------------
-- 表 2: messages (消息表)
-- 存储每个会话中的所有消息（用户消息 + AI回复）
-- 外键→conversations.id (级联删除)
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `messages` (
  `id`              VARCHAR(36)     NOT NULL COMMENT '消息唯一标识',
  `conversation_id` VARCHAR(36)     NOT NULL COMMENT '所属会话ID',
  `role`            VARCHAR(10)     NOT NULL COMMENT '角色: user/assistant/system',
  `model_id`        VARCHAR(100)    DEFAULT NULL COMMENT 'AI模型ID(仅assistant消息)',
  `provider`        VARCHAR(20)     DEFAULT NULL COMMENT '服务商类型(仅assistant消息)',
  `content`         LONGTEXT        NOT NULL COMMENT '消息内容',
  `thinking_content` LONGTEXT       DEFAULT NULL COMMENT 'AI模型思考过程内容(如DeepSeek Reasoner的推理过程)', -- v1.1 新增
  `round`           INT             NOT NULL DEFAULT 0 COMMENT '所属轮次',
  `created_at`      BIGINT          NOT NULL COMMENT '创建时间戳(毫秒)',
  `is_streaming`    TINYINT(1)      DEFAULT 0 COMMENT '是否正在流式传输',
  `usage`           JSON            DEFAULT NULL COMMENT 'Token用量统计',
  `finish_reason`   VARCHAR(20)     DEFAULT NULL COMMENT '结束原因: stop/length/error',
  `error`           TEXT            DEFAULT NULL COMMENT '错误信息',
  PRIMARY KEY (`id`),
  INDEX `idx_conversation_id` (`conversation_id`),
  INDEX `idx_created_at` (`created_at`),
  CONSTRAINT `fk_messages_conversation`
    FOREIGN KEY (`conversation_id`)
    REFERENCES `conversations` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI圆桌消息表';

-- -----------------------------------------------------------
-- 表 3: provider_configs (服务商配置表)
-- 存储各个AI服务商的API配置信息
-- ⚠️ 注意: api_key字段将在v4.0迁移后废弃，改用api_keys表
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `provider_configs` (
  `id`               VARCHAR(20)     NOT NULL COMMENT '服务商类型: gemini/deepseek/kimi/siliconflow',
  `api_key`          VARCHAR(500)    NOT NULL DEFAULT '' COMMENT 'API密钥 (v4.0后废弃，请使用api_keys表)',
  `available_models` JSON            NOT NULL COMMENT '可用模型列表',
  `selected_models`  JSON            NOT NULL COMMENT '用户选中的模型列表',
  `active_models`    JSON            NOT NULL COMMENT '当前激活的模型列表',
  `updated_at`       BIGINT          NOT NULL COMMENT '最后更新时间戳(毫秒)',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI服务商配置表';

-- ============================================================
-- 第二部分: 代理与自定义供应商扩展 (v3.0)
-- ============================================================

-- -----------------------------------------------------------
-- 表 4: proxy_configs (代理配置表)
-- 存储全局及各供应商的代理配置信息
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `proxy_configs` (
  `id`                    INT             NOT NULL AUTO_INCREMENT COMMENT '主键',
  `config_type`           VARCHAR(20)     NOT NULL COMMENT '配置类型: global/provider',
  `target_id`             VARCHAR(50)     DEFAULT NULL COMMENT '目标ID（global时为NULL，provider时为供应商ID）',
  `enabled`               TINYINT(1)      NOT NULL DEFAULT 0 COMMENT '是否启用',
  `protocol`              VARCHAR(10)     NOT NULL DEFAULT 'http' COMMENT '代理协议: http/https/socks5',
  `host`                  VARCHAR(255)    NOT NULL DEFAULT '127.0.0.1' COMMENT '代理主机地址',
  `port`                  INT             NOT NULL DEFAULT 10808 COMMENT '代理端口',
  `username`              VARCHAR(100)    DEFAULT NULL COMMENT '认证用户名',
  `password`              VARCHAR(255)    DEFAULT NULL COMMENT '认证密码',
  `use_global_override`   TINYINT(1)      NOT NULL DEFAULT 0 COMMENT '是否覆盖全局配置',
  `status_connected`      TINYINT(1)      DEFAULT NULL COMMENT '连接状态（NULL=未检测）',
  `status_latency`        INT             DEFAULT NULL COMMENT '延迟（毫秒）',
  `status_last_check`     BIGINT          DEFAULT NULL COMMENT '最后检测时间',
  `status_error`          TEXT            DEFAULT NULL COMMENT '最后错误信息',
  `created_at`            BIGINT          NOT NULL COMMENT '创建时间',
  `updated_at`            BIGINT          NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_config_target` (`config_type`, `target_id`),
  INDEX `idx_config_type` (`config_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代理配置表';

-- 插入默认全局代理配置
INSERT INTO `proxy_configs`
  (`config_type`, `enabled`, `protocol`, `host`, `port`, `created_at`, `updated_at`)
VALUES
  ('global', 0, 'http', '127.0.0.1', 10808, UNIX_TIMESTAMP(NOW()) * 1000, UNIX_TIMESTAMP(NOW()) * 1000);

-- 为每个预定义供应商插入默认代理配置
INSERT INTO `proxy_configs`
  (`config_type`, `target_id`, `enabled`, `created_at`, `updated_at`)
VALUES
  ('provider', 'gemini', 0, UNIX_TIMESTAMP(NOW()) * 1000, UNIX_TIMESTAMP(NOW()) * 1000),
  ('provider', 'deepseek', 0, UNIX_TIMESTAMP(NOW()) * 1000, UNIX_TIMESTAMP(NOW()) * 1000),
  ('provider', 'kimi', 0, UNIX_TIMESTAMP(NOW()) * 1000, UNIX_TIMESTAMP(NOW()) * 1000),
  ('provider', 'siliconflow', 0, UNIX_TIMESTAMP(NOW()) * 1000, UNIX_TIMESTAMP(NOW()) * 1000);

-- -----------------------------------------------------------
-- 表 5: custom_providers (自定义供应商表)
-- 存储用户添加的自定义AI服务商配置
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `custom_providers` (
  `id`                    VARCHAR(50)      NOT NULL COMMENT '供应商ID（custom_前缀）',
  `name`                  VARCHAR(100)     NOT NULL COMMENT '内部名称（唯一标识）',
  `display_name`          VARCHAR(200)     NOT NULL COMMENT '显示名称',
  `base_url`              VARCHAR(500)     NOT NULL COMMENT 'API基础URL',
  `api_key`               VARCHAR(500)     NOT NULL DEFAULT '' COMMENT 'API密钥',
  `protocol`              VARCHAR(30)      NOT NULL DEFAULT 'openai-compatible' COMMENT 'API协议',
  `models`                JSON             NOT NULL COMMENT '支持的模型列表JSON',
  `enabled`               TINYINT(1)       NOT NULL DEFAULT 1 COMMENT '是否启用',
  `use_proxy`             TINYINT(1)       NOT NULL DEFAULT 0 COMMENT '是否使用代理',
  `proxy_enabled`         TINYINT(1)       NOT NULL DEFAULT 0 COMMENT '该供应商代理开关',
  `created_at`            BIGINT           NOT NULL COMMENT '创建时间',
  `updated_at`            BIGINT           NOT NULL COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_name` (`name`),
  INDEX `idx_enabled` (`enabled`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='自定义供应商表';

-- ============================================================
-- 第三部分: 多密钥管理系统 (v4.0)
-- ============================================================

-- -----------------------------------------------------------
-- 表 6: api_keys (API密钥多密钥管理表)
-- 存储每个供应商的多个API密钥及其元数据
-- 支持主密钥+备用密钥、优先级排序、冷却机制
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `api_keys` (
  `id`                  VARCHAR(36)      NOT NULL COMMENT '密钥唯一标识 (UUID)',

  -- 供应商关联
  `provider_id`         VARCHAR(50)      NOT NULL COMMENT '关联的供应商ID',
  `provider_type`       VARCHAR(20)      NOT NULL DEFAULT 'predefined' COMMENT '供应商类型: predefined/custom',

  -- 密钥信息（加密存储）
  `key_name`            VARCHAR(100)     NOT NULL DEFAULT 'default' COMMENT '密钥名称 (用户自定义标识)',
  `encrypted_key`       TEXT             NOT NULL COMMENT 'AES-256-GCM加密后的密钥',
  `key_fingerprint`     VARCHAR(64)      NOT NULL COMMENT '密钥指纹 (SHA-256前64位, 用于去重)',
  `mask_display`        VARCHAR(64)      NOT NULL COMMENT '脱敏显示 (sk-****abcd)',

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
  `created_by`          VARCHAR(50)      DEFAULT NULL COMMENT '创建者 (system/user)',
  `notes`               VARCHAR(500)     DEFAULT NULL COMMENT '备注信息',
  `expires_at`          BIGINT           DEFAULT NULL COMMENT '过期时间戳 (NULL=永不过期)',

  -- 时间戳
  `created_at`          BIGINT           NOT NULL COMMENT '创建时间戳 (毫秒)',
  `updated_at`          BIGINT           NOT NULL COMMENT '更新时间戳 (毫秒)',

  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_provider_keyname` (`provider_id`, `key_name`),
  INDEX `idx_provider_id` (`provider_id`),
  INDEX `idx_provider_type` (`provider_type`),
  INDEX `idx_priority` (`priority`),
  INDEX `idx_status` (`status`),
  INDEX `idx_is_active` (`is_active`),
  INDEX `idx_cooldown` (`cooldown_until`),
  INDEX `idx_last_failure` (`last_failure_at`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API密钥多密钥管理表';

-- -----------------------------------------------------------
-- 表 7: api_call_logs (API调用日志表)
-- 记录每次API调用的详细信息，用于故障追踪和分析
-- 外键→api_keys.id (逻辑关联，非物理外键)
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `api_call_logs` (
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

  PRIMARY KEY (`id`),
  INDEX `idx_api_key_id` (`api_key_id`),
  INDEX `idx_provider_id` (`provider_id`),
  INDEX `idx_conversation_id` (`conversation_id`),
  INDEX `idx_is_success` (`is_success`),
  INDEX `idx_response_status` (`response_status`),
  INDEX `idx_error_type` (`error_type`),
  INDEX `idx_created_at` (`created_at`),
  INDEX `idx_error_time` (`is_success`, `created_at`)  -- 复合索引：快速查询失败日志
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API调用日志表';

-- -----------------------------------------------------------
-- 表 8: audit_logs (审计日志表)
-- 记录所有敏感操作，确保可追溯性
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `audit_logs` (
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

  PRIMARY KEY (`id`),
  INDEX `idx_action` (`action`),
  INDEX `idx_target_type` (`target_type`),
  INDEX `idx_target_id` (`target_id`),
  INDEX `idx_operator` (`operator`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='审计日志表';

-- -----------------------------------------------------------
-- 表 9: api_alerts (告警记录表)
-- 记录系统触发的各类告警信息
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `api_alerts` (
  `id`                  VARCHAR(36)      NOT NULL COMMENT '告警唯一标识 (UUID)',

  -- 告警分类
  `type`                VARCHAR(50)      NOT NULL COMMENT '告警类型: consecutive_failures/high_failure_rate/critical_failure_rate/all_keys_down/key_expiring/key_expired/rate_limit_imminent',
  `severity`            VARCHAR(20)      NOT NULL DEFAULT 'warning' COMMENT '严重级别: info/warning/critical',
  `message`             VARCHAR(500)     NOT NULL COMMENT '告警消息',

  -- 关联信息
  `provider_id`         VARCHAR(50)      NOT NULL COMMENT '关联的供应商ID',

  -- 时间戳
  `triggered_at`        BIGINT           NOT NULL COMMENT '触发时间戳 (毫秒)',
  `acknowledged_at`     BIGINT           DEFAULT NULL COMMENT '确认时间戳 (NULL=未确认)',

  -- 扩展元数据 (JSON格式)
  `metadata`            JSON             DEFAULT NULL COMMENT '附加元数据',

  PRIMARY KEY (`id`),
  INDEX `idx_type` (`type`),
  INDEX `idx_provider_id` (`provider_id`),
  INDEX `idx_severity` (`severity`),
  INDEX `idx_triggered_at` (`triggered_at`),
  INDEX `idx_acknowledged_at` (`acknowledged_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='告警记录表';

-- ============================================================
-- 第四部分: 数据迁移脚本 (v4.0 - 可选执行)
-- ============================================================
--
-- ⚠️ 重要提示:
-- 此脚本用于从 provider_configs.api_key 迁移现有密钥到 api_keys 表
-- 由于涉及 AES-256-GCM 加密，建议通过应用层 API 执行，而非直接运行 SQL
--
-- 如需手动执行，请先取消下面的注释并确保:
-- 1. 已设置 ENCRYPTION_MASTER_KEY 环境变量
-- 2. 理解此操作会将明文密钥存入 encrypted_key 字段（不安全！）
--

-- 为每个现有的供应商配置创建默认的主密钥记录
-- INSERT INTO `api_keys` (
--   `id`, `provider_id`, `provider_type`,
--   `key_name`, `encrypted_key`, `key_fingerprint`, `mask_display`,
--   `priority`, `weight`, `is_active`, `is_primary`, `status`,
--   `created_by`, `created_at`, `updated_at`
-- )
-- SELECT
--   UUID() as id,
--   pc.id as provider_id,
--   'predefined' as provider_type,
--   'primary-key' as key_name,
--   pc.api_key as encrypted_key,  -- ⚠️ 实际应先通过应用层AES加密
--   CONCAT('fp_', LEFT(SHA2(pc.api_key, 256), 64)) as key_fingerprint,
--   CASE
--     WHEN LENGTH(pc.api_key) > 12 THEN
--       CONCAT(LEFT(pc.api_key, 3), '****', RIGHT(pc.api_key, 4))
--     ELSE
--       '***masked***'
--   END as mask_display,
--   1 as priority,
--   100 as weight,
--   CASE WHEN pc.api_key != '' AND pc.api_key IS NOT NULL THEN 1 ELSE 0 END as is_active,
--   1 as is_primary,
--   CASE WHEN pc.api_key != '' AND pc.api_key IS NOT NULL THEN 'healthy' ELSE 'disabled' END as status,
--   'migration' as created_by,
--   UNIX_TIMESTAMP(NOW()) * 1000 as created_at,
--   UNIX_TIMESTAMP(NOW()) * 1000 as updated_at
-- FROM `provider_configs` pc
-- WHERE pc.api_key IS NOT NULL AND pc.api_key != '';

-- ============================================================
-- 第五部分: 验证脚本
-- ============================================================

SET FOREIGN_KEY_CHECKS = 1;

-- 显示所有表
SHOW TABLES;

-- 统计表数量
SELECT 
  COUNT(*) as total_tables
FROM information_schema.tables 
WHERE table_schema = 'ai_roundtable';

-- 验证关键索引
SELECT
  table_name,
  index_name,
  column_name
FROM information_schema.statistics
WHERE table_schema = 'ai_roundtable'
  AND index_name != 'PRIMARY'
ORDER BY table_name, index_name, seq_in_index;

-- ============================================================
-- 建表完成！
--
-- 📊 总计: 9 张表 + 1 个数据库
-- 📁 文件结构:
--   ├── conversations (会话元数据)
--   ├── messages (消息记录 + 思考内容)
--   ├── provider_configs (预定义供应商配置)
--   ├── proxy_configs (代理配置)
--   ├── custom_providers (自定义供应商)
--   ├── api_keys (多密钥管理) ⭐ v4.0
--   ├── api_call_logs (调用日志) ⭐ v4.0
--   ├── audit_logs (审计日志) ⭐ v4.0
--   └── api_alerts (告警记录) ⭐ v4.0
--
-- 🔗 关系图:
--   conversations ──┬──< messages (1:N, 级联删除)
--                     │
--   provider_configs ──< api_keys (1:N, 逻辑关联)
--   custom_providers ──┘
--                     │
--   api_keys ──< api_call_logs (1:N, 调用记录)
--
--   audit_logs (独立表, 记录所有敏感操作)
--   api_alerts (独立表, 记录系统告警)
-- ============================================================

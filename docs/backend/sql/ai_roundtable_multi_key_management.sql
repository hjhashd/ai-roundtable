-- ============================================================
-- AI Roundtable 多模型供应商API密钥管理系统
-- 数据库表结构 (v4.0)
--
-- 新增4张表:
--   1. api_keys - API密钥多密钥管理表
--   2. api_call_logs - API调用日志表
--   3. audit_logs - 审计日志表
--   4. api_alerts - 告警记录表
--
-- 执行方式: mysql -u root -p ai_roundtable < this_file.sql
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------
-- 表 6: api_keys (API密钥多密钥管理表)
-- 存储每个供应商的多个API密钥及其元数据
-- 支持主密钥+备用密钥、优先级排序、冷却机制
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `api_keys` (
  -- 主键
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
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API密钥多密钥管理表';

-- -----------------------------------------------------------
-- 表 7: api_call_logs (API调用日志表)
-- 记录每次API调用的详细信息，用于故障追踪和分析
-- -----------------------------------------------------------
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
  INDEX `idx_error_time` (`is_success`, `created_at`)  -- 复合索引：快速查询失败日志
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='API调用日志表';

-- -----------------------------------------------------------
-- 表 8: audit_logs (审计日志表)
-- 记录所有敏感操作，确保可追溯性
-- -----------------------------------------------------------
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

-- -----------------------------------------------------------
-- 表 9: api_alerts (告警记录表)
-- 记录系统触发的各类告警信息
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `api_alerts` (
  -- 主键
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

  -- 主键与索引
  PRIMARY KEY (`id`),
  INDEX `idx_type` (`type`),
  INDEX `idx_provider_id` (`provider_id`),
  INDEX `idx_severity` (`severity`),
  INDEX `idx_triggered_at` (`triggered_at`),
  INDEX `idx_acknowledged_at` (`acknowledged_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='告警记录表';

-- -----------------------------------------------------------
-- 数据迁移脚本：从 provider_configs 迁移现有密钥到 api_keys
-- 注意：此脚本需在应用层执行（需要先加密）
-- -----------------------------------------------------------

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
--   pc.api_key as encrypted_key,  -- 注意：实际应先通过应用层AES加密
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

-- 验证迁移结果
-- SELECT COUNT(*) as migrated_count FROM `api_keys` WHERE `provider_type` = 'predefined';

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- 建表完成！验证语句：
-- 
-- SHOW TABLES LIKE 'api_%';
-- DESCRIBE api_keys;
-- DESCRIBE api_call_logs;
-- DESCRIBE audit_logs;
-- ============================================================

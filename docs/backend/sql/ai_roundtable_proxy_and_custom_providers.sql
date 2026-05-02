-- ============================================================
-- AI Roundtable 数据库扩展脚本 v3.0
-- 新增表: proxy_configs (代理配置), custom_providers (自定义供应商)
-- ============================================================

USE `ai_roundtable`;

-- ============================================================
-- 表 4: proxy_configs (代理配置表)
-- 存储全局及各供应商的代理配置信息
-- ============================================================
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

-- ============================================================
-- 表 5: custom_providers (自定义供应商表)
-- 存储用户添加的自定义AI服务商配置
-- ============================================================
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

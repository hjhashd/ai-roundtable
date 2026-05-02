-- ============================================================
-- AI Roundtable 数据库创建脚本
-- 数据库名称: ai_roundtable
-- 存储引擎: InnoDB (支持事务和外键)
-- 字符集: utf8mb4 (支持 emoji 和特殊字符)
-- ============================================================

CREATE DATABASE IF NOT EXISTS `ai_roundtable`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `ai_roundtable`;

-- ============================================================
-- 表 1: conversations (会话表)
-- 存储每一次多模型圆桌讨论的会话元数据
-- ============================================================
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

-- ============================================================
-- 表 2: messages (消息表)
-- 存储每个会话中的所有消息（用户消息 + AI回复）
-- ============================================================
CREATE TABLE IF NOT EXISTS `messages` (
  `id`              VARCHAR(36)     NOT NULL COMMENT '消息唯一标识',
  `conversation_id` VARCHAR(36)     NOT NULL COMMENT '所属会话ID',
  `role`            VARCHAR(10)     NOT NULL COMMENT '角色: user/assistant/system',
  `model_id`        VARCHAR(100)    DEFAULT NULL COMMENT 'AI模型ID(仅assistant消息)',
  `provider`        VARCHAR(20)     DEFAULT NULL COMMENT '服务商类型(仅assistant消息)',
  `content`         LONGTEXT        NOT NULL COMMENT '消息内容',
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

-- ============================================================
-- 表 3: provider_configs (服务商配置表)
-- 存储各个AI服务商的API配置信息
-- ============================================================
CREATE TABLE IF NOT EXISTS `provider_configs` (
  `id`               VARCHAR(20)     NOT NULL COMMENT '服务商类型: gemini/deepseek/kimi/siliconflow',
  `api_key`          VARCHAR(500)    NOT NULL DEFAULT '' COMMENT 'API密钥',
  `available_models` JSON            NOT NULL COMMENT '可用模型列表',
  `selected_models`  JSON            NOT NULL COMMENT '用户选中的模型列表',
  `active_models`    JSON            NOT NULL COMMENT '当前激活的模型列表',
  `updated_at`       BIGINT          NOT NULL COMMENT '最后更新时间戳(毫秒)',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI服务商配置表';

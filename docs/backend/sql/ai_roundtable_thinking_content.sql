-- ============================================================
-- AI Roundtable 数据库迁移脚本
-- 版本: v1.1 (思考内容持久化支持)
-- 日期: 2026-05-02
-- 说明: 为 messages 表添加 thinking_content 字段，用于存储 AI 模型的思考过程
-- 兼容性: 支持 MySQL 5.7+ / 8.0+
-- ============================================================

USE `ai_roundtable`;

-- ============================================================
-- 迁移: 添加 thinking_content 字段到 messages 表
-- 注意: MySQL 不支持 ALTER TABLE ADD COLUMN IF NOT EXISTS
--       所以先用存储过程/变量判断是否已存在
-- ============================================================

SET @column_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = 'ai_roundtable'
    AND TABLE_NAME = 'messages'
    AND COLUMN_NAME = 'thinking_content'
);

-- 仅当字段不存在时才执行 ALTER
SET @sql = IF(@column_exists = 0,
  'ALTER TABLE `messages` ADD COLUMN `thinking_content` LONGTEXT DEFAULT NULL COMMENT ''AI模型思考过程内容(如DeepSeek Reasoner的推理过程)'' AFTER `content`',
  'SELECT "Column thinking_content already exists" as message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ============================================================
-- 验证迁移结果
-- ============================================================

SELECT 
  COLUMN_NAME,
  DATA_TYPE,
  IS_NULLABLE,
  COLUMN_COMMENT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'ai_roundtable'
  AND TABLE_NAME = 'messages'
  AND COLUMN_NAME = 'thinking_content';

-- 如果看到一行结果，说明迁移成功！

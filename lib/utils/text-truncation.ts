/**
 * 智能文本截断工具函数
 *
 * @description
 * 提供智能的文本截断功能，避免在词语中间截断
 * 支持中英文混合文本，自动识别词边界
 *
 * @module utils/text-truncation
 */

/**
 * 智能截断文本（避免在词语中间截断）
 *
 * @param {string} text - 原始文本
 * @param {number} maxLength - 最大长度（默认 30）
 * @param {string} suffix - 截断后缀（默认 '...'）
 * @returns {string} 截断后的文本
 *
 * @description
 * 截断规则：
 * 1. 中文：每个字符都是独立的，可在任意位置截断
 * 2. 英文：在单词边界处截断（空格、标点）
 * 3. 混合文本：优先在标点或空格处截断
 * 4. 如果无法找到合适的边界点，回退到硬截断
 *
 * @example
 * // 基本用法
 * smartTruncate('这是一个很长的中文标题用于测试', 10)
 * // 返回: '这是一个很长的...'
 *
 * // 英文文本
 * smartTruncate('This is a very long English title', 15)
 * // 返回: 'This is a very...'
 *
 * // 混合文本
 * smartTruncate('AI对话：关于人工智能的未来发展趋势讨论', 20)
 * // 返回: 'AI对话：关于人工智能的...'
 */
export function smartTruncate(text: string, maxLength: number = 30, suffix: string = '...'): string {
  if (!text || text.length <= maxLength) {
    return text;
  }

  const truncatedText = text.substring(0, maxLength);

  if (isChineseText(text)) {
    return truncatedText + suffix;
  }

  const lastSpace = truncatedText.lastIndexOf(' ');
  const lastPunctuation = Math.max(
    truncatedText.lastIndexOf('.'),
    truncatedText.lastIndexOf(','),
    truncatedText.lastIndexOf('!'),
    truncatedText.lastIndexOf('?'),
    truncatedText.lastIndexOf(';'),
    truncatedText.lastIndexOf(':')
  );

  let cutPoint = Math.max(lastSpace, lastPunctuation);

  if (cutPoint > maxLength * 0.6) {
    return text.substring(0, cutPoint) + suffix;
  }

  return truncatedText + suffix;
}

function isChineseText(text: string): boolean {
  const chineseCharCount = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  return chineseCharCount > text.length * 0.5;
}

/**
 * 验证对话标题是否有效
 *
 * @param {string} title - 待验证的标题
 * @returns {{ valid: boolean, error?: string, sanitized?: string }} 验证结果
 *
 * @description
 * 验证规则：
 * 1. 不能为空或仅包含空白字符
 * 2. 长度限制：1-100 个字符
 * 3. 移除首尾空白字符
 * 4. 过滤特殊控制字符（保留中文、英文、数字、常用标点）
 *
 * @example
 * validateTitle('  Hello World  ')
 * // 返回: { valid: true, sanitized: 'Hello World' }
 *
 * validateTitle('')
 * // 返回: { valid: false, error: '标题不能为空' }
 */
export function validateTitle(title: string): { valid: boolean; error?: string; sanitized?: string } {
  if (!title || title.trim().length === 0) {
    return { valid: false, error: '标题不能为空' };
  }

  const sanitized = title
    .trim()
    .replace(/[\x00-\x1F\x7F]/g, '')
    .slice(0, 100);

  if (sanitized.length === 0) {
    return { valid: false, error: '标题不能只包含特殊字符' };
  }

  return { valid: true, sanitized };
}

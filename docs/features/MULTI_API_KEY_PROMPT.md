# 多模型供应商API密钥管理系统 - AI生成提示词

> **使用方法**: 复制以下内容到新窗口，配合 `MULTI_API_KEY_SPEC.md` 文档使用

---

## 提示词（直接复制）

```
你是一个资深的全栈开发工程师（Next.js + React + MySQL），请根据以下功能规格说明书，完整实现"多模型供应商API密钥管理系统"。

## 参考文档
请先阅读这个规格说明书（已提供文件路径或内容）：
📄 docs/features/MULTI_API_KEY_SPEC.md

## 已完成的基础设施（无需重复实现）
以下文件已经创建好，你可以直接 import 使用：
1. ✅ SQL建表脚本: docs/backend/sql/ai_roundtable_multi_key_management.sql (3张表: api_keys, api_call_logs, audit_logs)
2. ✅ 类型定义: types/api-key.ts (所有接口类型)
3. ✅ 工具函数: lib/utils/key-fingerprint.ts (SHA-256指纹), lib/utils/key-masking.ts (密钥脱敏)
4. ✅ API客户端: lib/db.ts (新增15个多密钥相关方法)

## 现有项目技术栈（必须兼容）
- **前端**: React 19 + Next.js 16 (App Router) + Tailwind CSS v4 + TypeScript
- **后端**: MySQL 8.0+ (mysql2连接池) + Next.js API Routes
- **现有库**: lucide-react(图标), motion/react(动画), recharts(图表)
- **加密**: lib/crypto.ts 已有 AES-256-GCM 加解密函数（encryptData/decryptData）
- **数据库**: lib/mysql.ts 已有连接池 pool
- **代理**: lib/proxy/proxy-agent.ts 已有 fetchWithProxy() 用于undici代理请求

## 需要你实现的内容（按顺序）

### 第一部分：核心服务层（lib/services/）
1. **key-rotation.ts** - 密钥轮换服务
   - selectBestKey(providerId): 选择最佳可用密钥（含缓存30s TTL）
   - handleFailure(apiKeyId, error): 处理失败（记录日志+更新统计+判断冷却）
   - handleSuccess(apiKeyId, responseTimeMs): 处理成功（重置失败计数）
   - recoverCooledDownKeys(): 定期恢复冷却中的密钥

2. **health-monitor.ts** - 健康监控服务
   - calculateProviderHealth(stats, keys): 计算供应商健康状态(excellent/good/warning/critical)
   - getProviderStats24h(providerId): 聚合24小时统计数据
   - getAllProvidersHealthStatus(): 获取所有供应商健康汇总

3. **alert-manager.ts** - 告警管理服务
   - checkAndTriggerAlerts(): 检查并触发告警（7种告警类型）
   - createAlert(): 创建告警（去重+冷却5分钟）
   - acknowledgeAlert(): 确认告警

### 第二部分：API路由层（app/api/api-keys/）
实现13个API端点（详见规格书第五章）：
- CRUD: GET/POST /api/api-keys, GET/PUT/DELETE /api/api-keys/[id]
- 操作: POST toggle, POST set-primary
- 监控: GET failure-logs, GET health-status, GET/POST alerts

### 第三部分：前端组件（components/settings/ + hooks/）
1. **useMultiKeyManager.ts** Hook - 封装所有API调用和状态管理
2. **MultiKeyClient.tsx** - 容器组件（3个Tab切换）
3. **MultiKeyProviderCard.tsx** - 供应商密钥卡片
4. **AddKeyModal.tsx** - 添加密钥弹窗（表单验证）
5. **HealthDashboard.tsx** - 健康仪表盘（Recharts图表）
6. **FailureLogViewer.tsx** - 日志查看器（筛选+分页+导出）

### 第四部分：集成到现有系统
修改 app/api/chat/route.ts：
- 在handleGemini/handleOpenAICompatible中集成KeyRotationService
- 成功/失败时调用handleSuccess/handleFailure
- 保持向后兼容（如果api_keys表无数据则fallback到原有逻辑）

## 关键要求
1. **代码质量**: TypeScript严格模式，无any类型（必要时用类型断言并注释原因）
2. **错误处理**: 完善的错误处理和用户友好的错误消息
3. **性能**: 密钥选择<10ms，故障切换<500ms
4. **安全**: API Key全程加密传输和存储，前端只展示脱敏信息
5. **风格**: 与现有代码风格一致（参考 components/settings/ 下现有组件）
6. **注释**: 中文注释，关键算法添加说明

## 输出要求
请按以下格式输出每个文件的完整代码：
---
### 📁 [文件路径]
\`\`\`typescript
// 完整代码...
\`\`\`
---

## 验证标准
完成后应能通过：
1. npm run build (构建成功)
2. npm run dev (启动无报错)
3. 在 /settings/api-keys 页面看到新的多密钥管理界面
```

---

## 使用步骤

### Step 1: 准备文档
确保新窗口能访问到精简版规格书：
- 方式A：直接粘贴 `MULTI_API_KEY_SPEC.md` 的全部内容
- 方式B：如果AI支持文件读取，提供文件路径

### Step 2: 发送提示词
复制上方 ``` 包裹的完整提示词

### Step 3: 按模块生成
建议让AI分批输出（避免上下文过长）：
- 批次1: 核心服务层（3个service文件）
- 批次2: API路由层（7个route文件）
- 批次3: 前端Hook + 核心组件
- 批次4: 仪表盘组件 + 日志查看器
- 批次5: 集成测试与构建验证

### Step 4: 验证
```bash
npm run build    # 应该成功
npm run dev      # 启动后访问 http://localhost:3000/settings/api-keys
```

---

## 提示词优化建议（可选调整）

### 如果需要更详细的实现指导
在提示词中添加：
```
## 详细实现指引
请参考以下伪代码逻辑（来自原始计划文档）：

[此处可选择性粘贴 MULTI_API_KEY_MANAGEMENT_PLAN.md 中的关键算法章节]
```

### 如果需要分模块独立生成
将大提示词拆分为多个小提示词：
1. "先实现 key-rotation.ts 密钥轮换服务"
2. "再实现 /api/api-keys 的CRUD路由"
3. "然后实现前端 MultiKeyClient 组件"
...

### 如果需要保持风格一致
在提示词中添加：
```
## 代码风格参考
请参考以下现有文件的编码风格：
- components/settings/ApiKeyManager.tsx (现有的单密钥管理组件)
- app/api/chat/route.ts (现有的对话接口)
- hooks/useProviderConfig.ts (现有的配置Hook)
```

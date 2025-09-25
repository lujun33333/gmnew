# Tasks: 玩家背包（Inventory）

**输入**: 来自 `/specs/003-inventory-what-why/` 的设计文档
**前置条件**: plan.md, research.md, data-model.md, contracts/, quickstart.md

## 任务分解（≤10个任务）

基于实施计划和用户需求 I-01 到 I-09，以下是可执行的任务：

### 阶段 3.1：数据层设置
- [ ] **I-01** [P] Prisma 模型与迁移 (item & itemallnew 关系、复合主键、名称列 @map)
  - **目标**: 建立数据库schema和模型关系
  - **输出**: `prisma/schema.prisma` 包含 InventoryItem、ItemDefinition、AuditLog 模型；迁移文件
  - **验收**: 模型包含所有必需字段和 @map 装饰器、唯一约束、索引；迁移成功运行
  - **命令**: `npx prisma db push`, `npx prisma generate`
  - **依赖**: []

### 阶段 3.2：校验层
- [ ] **I-02** [P] 校验器 src/lib/validators/inventory.ts (查询/创建/增量 Patch)
  - **目标**: 创建Zod校验schema用于API参数验证
  - **输出**: `src/lib/validators/inventory.ts` 包含 CreateInventoryItemSchema、UpdateInventoryItemSchema、DeleteInventoryItemSchema
  - **验收**: 所有校验schema处理必需字段、增量操作、互斥规则
  - **命令**: 所有校验场景的单元测试通过
  - **依赖**: [I-01]

### 阶段 3.3：API 实现（读操作）
- [ ] **I-03** [P] 列表/详情 API (含 include 名称)
  - **目标**: 实现GET端点用于查询背包列表和道具详情
  - **输出**: `src/pages/api/players/[uin]/inventory/index.ts`, `src/pages/api/players/[uin]/inventory/[itemId].ts`
  - **验收**: API返回包含 itemallnew join 中 itemName 的分页结果，支持所有筛选参数
  - **命令**: GET端点的合约测试通过
  - **依赖**: [I-01, I-02]

### 阶段 3.4：API 实现（写操作）
- [ ] **I-04** 写操作 API (POST/PATCH/DELETE; PATCH 仅白名单、ItemNum 增量; 写审计并返回 {auditId})
  - **目标**: 实现写操作端点，包含审计跟踪
  - **输出**: inventory API文件中的 POST、PATCH、DELETE 方法；审计集成
  - **验收**: 所有写操作生成 auditId，PATCH 支持增量操作，DELETE 需要管理员角色
  - **命令**: 所有写操作的合约测试通过；生成审计日志
  - **依赖**: [I-03]

### 阶段 3.5：导航集成
- [ ] **I-05** [P] 顶级菜单插入与排序 (/inventory 在"玩家管理"之后、"实时监控"之前)
  - **目标**: 在现有导航中添加背包菜单项
  - **输出**: 在正确位置包含背包菜单项的更新导航组件
  - **验收**: 菜单项出现在"玩家管理"和"实时监控"之间，路由到 /inventory
  - **命令**: E2E测试验证菜单位置和导航
  - **依赖**: []

### 阶段 3.6：入口页面
- [ ] **I-06** [P] /inventory 入口页 (输入 UIN → 跳转 /players/[uin]/inventory)
  - **目标**: 创建背包功能入口页面
  - **输出**: `src/pages/inventory.tsx` 包含 UIN 输入表单和导航逻辑
  - **验收**: 页面接受 UIN 输入，验证格式，重定向到玩家背包页面
  - **命令**: E2E测试覆盖 UIN 输入和重定向流程
  - **依赖**: [I-05]

### 阶段 3.7：主背包页面
- [ ] **I-07** /players/[uin]/inventory 页面 (表格/搜索/分页/列显隐/编辑对话框: Diff+二次确认+审计提示)
  - **目标**: 实现主要的背包管理界面
  - **输出**: `src/pages/players/[uin]/inventory.tsx` 包含完整的背包管理 UI
  - **验收**: 页面包含分页表格、搜索/筛选、列可见性、带差异预览和确认的编辑模态框
  - **命令**: E2E测试覆盖 quickstart.md 中的所有 UI 交互和工作流程
  - **依赖**: [I-03, I-04, I-06]

### 阶段 3.8：全面测试
- [ ] **I-08** 测试 (unit/integration/E2E: 增量/越权/并发409/审计回滚)
  - **目标**: 实现完整的测试覆盖
  - **输出**: `tests/unit/` 中的单元测试、`tests/integration/` 中的集成测试、`tests/e2e/` 中的 E2E 测试
  - **验收**: quickstart.md 中的所有测试场景通过；覆盖边界情况（负数量、未授权访问、并发）
  - **命令**: `npm test`, `npm run test:e2e`, `npm run test:integration`
  - **依赖**: [I-07]

### 阶段 3.9：文档与变更记录
- [ ] **I-09** [P] 文档与变更记录 (docs/changelog.md)
  - **目标**: 更新项目文档和变更记录
  - **输出**: 更新 `docs/changelog.md`，包含功能描述和 API 文档
  - **验收**: 文档包括 API 端点、用户指南和技术实现说明
  - **命令**: 文档审查清单完成
  - **依赖**: [I-08]

## 依赖关系图
```
I-01 → I-02 → I-03 → I-04 → I-07 → I-08 → I-09
I-05 → I-06 ↗
```

## 并行执行分组
- **组 1**: I-01, I-05, I-09 (独立的设置任务)
- **组 2**: I-02 (在 I-01 之后)
- **组 3**: I-03, I-06 (在 I-02, I-05 之后)
- **顺序执行**: I-04 → I-07 → I-08

## 性能要求
- API P95 延迟 < 200ms
- 大型背包的分页
- 90天保留期的审计跟踪
- RBAC 权限执行

## 质量门控
- [ ] 实现前所有合约测试通过
- [ ] 项目章程合规性验证（代码质量、测试、用户体验、性能、安全性）
- [ ] quickstart.md 中的手动测试场景完成
- [ ] 审计操作中无安全漏洞
- [ ] 增量操作不能创建负数量

## 任务执行说明
- 每个任务应包括使用约定式提交格式的 git 提交
- TDD 方法：测试先失败，然后实现使其通过
- 所有数据库操作必须是原子的并经过审计
- UI 组件应使用 shadcn/ui 并遵循液态玻璃设计
- 错误处理必须返回合适的 HTTP 状态码和清晰的消息

## 准备实施
此任务分解涵盖了实施计划的所有要求：
✅ 带有遗留列映射的 Prisma 模型
✅ 所有 API 操作的 Zod 校验
✅ 带有审计跟踪的完整 API 实现
✅ 导航集成和用户界面
✅ 全面的测试策略
✅ 文档和变更跟踪

总任务数：9 个（在 ≤10 个要求内）
预计执行时间：并行执行 3-4 天

# 实现计划：玩家背包（Inventory）

**分支**: `003-inventory-what-why` | **日期**: 2025-09-25 | **规格**: [spec.md](./spec.md)
**输入**: 来自 `/specs/003-inventory-what-why/spec.md` 的功能规格说明

## 执行流程（/plan 命令范围）
```
1. 从输入路径加载功能规格
   → 如果未找到: ERROR "No feature spec at {path}"
2. 填充技术上下文（扫描 NEEDS CLARIFICATION）
   → 从上下文中检测项目类型（web=frontend+backend, mobile=app+api）
   → 基于项目类型设置结构决策
3. 基于章程文档内容填充章程检查部分
4. 评估下面的章程检查部分
   → 如果存在违规: 在复杂度跟踪中记录
   → 如果无法证明合理性: ERROR "Simplify approach first"
   → 更新进度跟踪: 初始章程检查
5. 执行阶段 0 → research.md
   → 如果仍有 NEEDS CLARIFICATION: ERROR "Resolve unknowns"
6. 执行阶段 1 → contracts, data-model.md, quickstart.md, 代理特定模板文件（如 `CLAUDE.md` for Claude Code, `.github/copilot-instructions.md` for GitHub Copilot, `GEMINI.md` for Gemini CLI, `QWEN.md` for Qwen Code 或 `AGENTS.md` for opencode）
7. 重新评估章程检查部分
   → 如果有新违规: 重构设计，返回阶段 1
   → 更新进度跟踪: 设计后章程检查
8. 规划阶段 2 → 描述任务生成方法（不要创建 tasks.md）
9. 停止 - 准备执行 /tasks 命令
```

**重要**: /plan 命令在第 7 步停止。阶段 2-4 由其他命令执行：
- 阶段 2: /tasks 命令创建 tasks.md
- 阶段 3-4: 实现执行（手动或通过工具）

## 概述
为 GM 管理员创建一个综合的玩家背包管理系统。该系统支持查看、搜索、添加、更新和删除玩家背包物品，具有完整的审计跟踪和基于角色的访问控制。功能包括分页物品列表、搜索/过滤功能、基于差值的数量调整，以及对破坏性操作的强制确认。

## 技术上下文
**语言/版本**: TypeScript 5+ with Next.js 14
**主要依赖**: Next.js, React, Tailwind CSS, shadcn/ui, next-themes, Zod, Prisma
**存储**: MySQL database with Prisma ORM
**测试**: Jest for unit tests, Playwright for E2E testing, API testing with supertest
**目标平台**: Web application (browser-based)
**项目类型**: web - frontend + backend (Next.js full-stack)
**性能目标**: API P95 latency < 200ms, paginated lists for large datasets
**约束条件**: RBAC permissions (viewer/editor/admin), audit trail mandatory, delta operations prevent negative quantities
**规模/范围**: GM tool module, supports thousands of inventory items per player, full CRUD operations with audit

## 章程检查
*门禁: 必须在阶段 0 研究前通过。阶段 1 设计后重新检查。*

### 代码质量标准检查
- [x] TypeScript strict mode 配置已验证
- [x] ESLint and Prettier 设置已确认
- [x] Conventional commit 格式已记录
- [x] 模块单一职责设计已规划
- [x] JSDoc 文档策略已定义

### 测试要求检查
- [x] Unit/Integration 测试策略已定义
- [x] 关键路径的 E2E 测试计划
- [x] CI 管道门禁已配置 (lint/build/test/e2e)

### UX 一致性检查
- [x] Liquid glass UI 设计系统已规划
- [x] Dark/light theme 实现策略
- [x] 响应式设计要求已记录
- [x] 字段级差异预览设计
- [x] 双重确认流程已规划

### 性能标准检查
- [x] 带索引计划的分页策略
- [x] API P95 延迟目标低于 200ms
- [x] 连接池设计
- [x] 幂等操作策略

### 安全与审计检查
- [x] RBAC 实现计划 (viewer/editor/admin)
- [x] 审计跟踪设计 (before/after/rollback/idempotency/reason)
- [x] 高风险操作的双重确认
- [x] 90 天审计保留策略

## 项目结构

### 文档（此功能）
```
specs/[###-feature]/
├── plan.md              # 此文件（/plan 命令输出）
├── research.md          # 阶段 0 输出（/plan 命令）
├── data-model.md        # 阶段 1 输出（/plan 命令）
├── quickstart.md        # 阶段 1 输出（/plan 命令）
├── contracts/           # 阶段 1 输出（/plan 命令）
└── tasks.md             # 阶段 2 输出（/tasks 命令 - 不由 /plan 创建）
```

### 源代码（仓库根目录）
```
# 选项 1: 单一项目（默认）
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# 选项 2: Web 应用（当检测到 "frontend" + "backend" 时）
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# 选项 3: Mobile + API（当检测到 "iOS/Android" 时）
api/
└── [同上述 backend]

ios/ or android/
└── [平台特定结构]
```

**结构决策**: 选项 2（Web 应用）- 这是一个 Next.js 全栈应用，包含前端和后端组件

## 阶段 0：概述与研究
1. **从上述技术上下文中提取未知项**：
   - 对于每个 NEEDS CLARIFICATION → 研究任务
   - 对于每个依赖 → 最佳实践任务
   - 对于每个集成 → 模式任务

2. **生成并派发研究代理**：
   ```
   For each unknown in Technical Context:
     Task: "Research {unknown} for {feature context}"
   For each technology choice:
     Task: "Find best practices for {tech} in {domain}"
   ```

3. **在 `research.md` 中整合发现**，使用格式：
   - Decision: [选择的内容]
   - Rationale: [选择原因]
   - Alternatives considered: [评估的其他选项]

**输出**: research.md，解决所有 NEEDS CLARIFICATION

## 阶段 1：设计与契约
*前置条件：research.md 完成*

1. **从功能规格中提取实体** → `data-model.md`：
   - 实体名称、字段、关系
   - 来自需求的验证规则
   - 适用的状态转换

2. **从功能需求生成 API 契约**：
   - 对于每个用户操作 → 端点
   - 使用标准 REST/GraphQL 模式
   - 输出 OpenAPI/GraphQL schema 到 `/contracts/`

3. **从契约生成契约测试**：
   - 每个端点一个测试文件
   - 断言请求/响应模式
   - 测试必须失败（尚未实现）

4. **从用户故事中提取测试场景**：
   - 每个故事 → 集成测试场景
   - 快速开始测试 = 故事验证步骤

5. **增量更新代理文件**（O(1) 操作）：
   - 运行 `.specify/scripts/powershell/update-agent-context.ps1 -AgentType claude`
     **重要**：完全按照上述指定执行。不要添加或删除任何参数。
   - 如果存在：仅从当前计划添加新技术
   - 保留标记之间的手动添加
   - 更新最近更改（保留最后 3 个）
   - 保持在 150 行以下以提高 token 效率
   - 输出到仓库根目录

**输出**: data-model.md, /contracts/*, 失败的测试, quickstart.md, 代理特定文件

## 阶段 2：任务规划方法
*本节描述 /tasks 命令将执行的内容 - 在 /plan 期间不要执行*

**任务生成策略**：
- 加载 `.specify/templates/tasks-template.md` 作为基础
- 从阶段 1 设计文档生成任务（contracts, data model, quickstart）
- 每个 contract → contract 测试任务 [P]
- 每个实体 → 模型创建任务 [P]
- 每个用户故事 → 集成测试任务
- 实现任务以使测试通过

**排序策略**：
- TDD 顺序：测试在实现之前
- 依赖顺序：Models before services before UI
- 标记 [P] 表示并行执行（独立文件）

**预估输出**：tasks.md 中 25-30 个编号、有序的任务

**重要**：此阶段由 /tasks 命令执行，不是由 /plan 执行

## 阶段 3+：未来实现
*这些阶段超出了 /plan 命令的范围*

**阶段 3**：任务执行（/tasks 命令创建 tasks.md）
**阶段 4**：实现（遵循章程原则执行 tasks.md）
**阶段 5**：验证（运行测试、执行 quickstart.md、性能验证）

## 复杂度跟踪
*仅在章程检查有必须证明合理性的违规时填写*

| 违规 | 需要原因 | 拒绝更简单替代方案的原因 |
|------|----------|--------------------------|
| [例如，第4个项目] | [当前需求] | [为什么3个项目不够] |
| [例如，Repository 模式] | [具体问题] | [为什么直接数据库访问不够] |


## 进度跟踪
*此检查清单在执行流程期间更新*

**阶段状态**：
- [x] 阶段 0：研究完成（/plan 命令）
- [x] 阶段 1：设计完成（/plan 命令）
- [x] 阶段 2：任务规划完成（/plan 命令 - 仅描述方法）
- [x] 阶段 3：任务已生成（/tasks 命令）
- [ ] 阶段 4：实现完成
- [ ] 阶段 5：验证通过

**门禁状态**：
- [x] 初始章程检查：通过
- [x] 设计后章程检查：通过
- [x] 所有 NEEDS CLARIFICATION 已解决
- [ ] 复杂度偏差已记录（无需要）

---
*基于 Constitution v1.0.0 - 参见 `/memory/constitution.md`*

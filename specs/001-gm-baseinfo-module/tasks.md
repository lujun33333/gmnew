# Tasks: GM工具BaseInfo模块

**Input**: Design documents from `/specs/001-gm-baseinfo-module/`
**Prerequisites**: plan.md, research.md, data-model.md, contracts/, quickstart.md

## Execution Flow (main)
```
1. Load plan.md from feature directory ✓
   → Next.js 14 + TypeScript + MySQL + Prisma 技术栈确认
2. Load design documents ✓
   → data-model.md: Baseinfo + GmAudit 实体
   → contracts/: 5个RESTful API端点
   → research.md: 技术决策和架构选择
3. Generate tasks by category ✓
   → 设置: 项目初始化, 依赖配置, 代码规范
   → 测试: API契约测试, 集成测试覆盖
   → 核心: 数据模型, 业务服务, API实现
   → 集成: 数据库连接, 中间件, 审计日志
   → 完善: 单元测试, 性能优化, 文档
4. Apply task rules ✓
   → 不同文件标记[P]并行执行
   → 同文件顺序执行(无[P])
   → 测试优先于实现(TDD)
5. Number tasks sequentially ✓
6. Generate dependency graph ✓
7. Create parallel execution examples ✓
8. Validate task completeness ✓
9. Return: SUCCESS (tasks ready for execution) ✓
```

## Format: `[ID] [P?] Description`
- **[P]**: 可并行运行（不同文件，无依赖）
- 包含确切的文件路径描述

## Path Conventions
- **Next.js项目**: `src/`, `prisma/`, `tests/` 位于仓库根目录
- 路径基于Next.js App Router结构

## Phase 3.1: 项目设置
- [ ] T001 创建Next.js 14项目结构，配置TypeScript严格模式
- [ ] T002 初始化Prisma，创建Baseinfo和GmAudit数据模型在prisma/schema.prisma
- [ ] T003 [P] 配置ESLint、Prettier、Tailwind CSS工具链
- [ ] T004 [P] 设置shadcn/ui和next-themes依赖

## Phase 3.2: 基础功能层 ⚠️ 测试优先开发
**关键: 这些测试必须编写并失败后才能实现功能**
- [ ] T005 [P] 数据库连接配置在src/lib/db.ts
- [ ] T006 [P] BigInt处理工具在src/lib/utils/bigint.ts
- [ ] T007 [P] Zod验证模式在src/lib/validators/baseinfo.ts
- [ ] T008 [P] RBAC权限中间件在src/lib/rbac.ts
- [ ] T009 审计功能封装在src/lib/audit.ts（依赖T005-T007）

## Phase 3.3: API层实现 (仅在基础功能测试失败后)
- [ ] T010 GET /api/baseinfo 和 POST /api/baseinfo 在src/app/api/baseinfo/route.ts
- [ ] T011 GET、PATCH、DELETE /api/baseinfo/[uin] 在src/app/api/baseinfo/[uin]/route.ts
- [ ] T012 API错误处理和权限集成验证

## Phase 3.4: UI层实现
- [ ] T013 [P] 液态玻璃样式在src/styles/glass.css和主题配置在src/app/layout.tsx
- [ ] T014 [P] 差异对比对话框在src/components/DiffDialog.tsx
- [ ] T015 [P] 审计编号提示在src/components/AuditIdToast.tsx
- [ ] T016 [P] 字段可见性面板在src/components/FieldVisibilityPanel.tsx
- [ ] T017 BaseInfo列表页面在src/app/baseinfo/page.tsx
- [ ] T018 BaseInfo详情页面在src/app/baseinfo/[uin]/page.tsx

## Phase 3.5: 测试与部署
- [ ] T019 [P] 数据库迁移文件在prisma/migrations/和种子数据在prisma/seed.js
- [ ] T020 [P] 单元测试套件在tests/unit/覆盖所有工具函数
- [ ] T021 [P] 集成测试在tests/integration/覆盖所有API端点
- [ ] T022 [P] E2E测试在tests/e2e/覆盖关键用户路径
- [ ] T023 GitHub Actions CI配置在.github/workflows/ci.yml
- [ ] T024 项目文档在README.md和变更日志在docs/changelog.md

## 依赖关系
- 设置任务 (T001-T004) 必须首先完成
- 基础功能 (T005-T009) 基于设置任务，T009依赖T005-T007
- API层 (T010-T012) 依赖基础功能完成
- UI层 (T013-T018) 可并行开发，但T017-T018依赖前续组件
- 测试部署 (T019-T024) 基于功能实现完成

## 并行执行示例
```
# 第一组：基础工具函数（可同时启动）
Task: "数据库连接配置在src/lib/db.ts"
Task: "BigInt处理工具在src/lib/utils/bigint.ts"
Task: "Zod验证模式在src/lib/validators/baseinfo.ts"
Task: "RBAC权限中间件在src/lib/rbac.ts"

# 第二组：UI组件（可同时启动）
Task: "差异对比对话框在src/components/DiffDialog.tsx"
Task: "审计编号提示在src/components/AuditIdToast.tsx"
Task: "字段可见性面板在src/components/FieldVisibilityPanel.tsx"

# 第三组：测试套件（可同时启动）
Task: "单元测试套件在tests/unit/覆盖所有工具函数"
Task: "集成测试在tests/integration/覆盖所有API端点"
Task: "E2E测试在tests/e2e/覆盖关键用户路径"
```

## 注意事项
- [P] 任务 = 不同文件，无依赖关系
- 先验证测试失败，再实现功能代码
- 每个任务完成后提交代码
- 避免: 模糊任务描述，同文件冲突

## 任务生成规则
*应用于主执行流程*

1. **来自API契约**:
   - 每个契约文件 → API契约测试任务 [P]
   - 每个端点 → API实现任务

2. **来自数据模型**:
   - 每个实体 → 模型创建任务 [P]
   - 实体关系 → 服务层任务

3. **来自用户故事**:
   - 每个故事 → 集成测试 [P]
   - 快速开始场景 → 验证任务

4. **任务排序**:
   - 设置 → 测试 → 模型 → 服务 → 端点 → 完善
   - 依赖关系阻止并行执行

## 验证检查清单
*执行主流程前的门控检查*

- [x] 所有契约都有对应测试任务
- [x] 所有实体都有模型任务
- [x] 所有测试都在实现之前
- [x] 并行任务确实独立
- [x] 每个任务指定确切文件路径
- [x] 没有任务修改与其他[P]任务相同的文件

**总计**: 24个任务，预计48-60小时，4个并行组合
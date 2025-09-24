# Implementation Plan: GM工具BaseInfo模块

**Branch**: `001-gm-baseinfo-module` | **Date**: 2025-09-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-gm-baseinfo-module/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path ✓
   → GM工具BaseInfo模块CRUD功能需求已确认
2. Fill Technical Context ✓
   → 项目类型：Web应用，技术栈已确定
3. Fill Constitution Check section ✓
   → 基于GM Tool Constitution v1.0.0验证
4. Evaluate Constitution Check section ✓
   → 无违规项，符合所有核心原则
5. Execute Phase 0 → research.md ✓
   → 技术决策研究已完成
6. Execute Phase 1 → contracts, data-model.md, quickstart.md ✓
   → 设计文档生成完毕
7. Re-evaluate Constitution Check section ✓
   → 设计后检查通过，无新违规
8. Plan Phase 2 → Task generation approach described ✓
9. STOP - Ready for /tasks command ✓
```

## Summary
实现GM工具的BaseInfo模块，提供玩家基础信息的完整CRUD管理功能。采用Next.js 14全栈架构，包含分页搜索、字段级差异预览、二次确认机制、完整审计追溯和RBAC权限控制。技术栈基于用户需求确定：Next.js + TypeScript + MySQL + Prisma，确保高性能和可维护性。

## Technical Context
**Language/Version**: TypeScript 5.0+, Node.js 18+
**Primary Dependencies**: Next.js 14 (App Router), Prisma 5.x, MySQL 8.0+, Tailwind CSS, shadcn/ui
**Storage**: MySQL 8.0+ (主数据库), Prisma ORM管理
**Testing**: Vitest (Unit/Integration), Playwright (E2E)
**Target Platform**: Web应用，支持现代浏览器
**Project Type**: Web - Next.js全栈应用
**Performance Goals**: API P95 < 200ms, 分页查询优化, 并发处理
**Constraints**: 严格TypeScript模式, 审计完整性, RBAC权限控制
**Scale/Scope**: 支持数万玩家数据管理，并发编辑冲突处理

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Code Quality Standards Check
- [x] TypeScript严格模式配置 - tsconfig.json strict: true
- [x] ESLint和Prettier强制执行 - 配置文件及pre-commit hooks
- [x] 约定式提交格式 - commitlint配置
- [x] 模块单一职责设计 - 服务层/仓储层分离
- [x] JSDoc文档策略 - 公共API和工具函数必须注释

### Testing Requirements Check
- [x] Unit/Integration测试策略 - Vitest覆盖业务逻辑
- [x] 关键路径E2E测试计划 - Playwright测试CRUD流程
- [x] CI管道配置 - GitHub Actions (lint/build/test/e2e)

### UX Consistency Check
- [x] 液态玻璃UI设计系统 - 自定义CSS + shadcn/ui
- [x] 深/浅主题实现策略 - next-themes集成
- [x] 响应式设计要求 - Tailwind响应式断点
- [x] 字段级diff预览设计 - 专用DiffDialog组件
- [x] 二次确认流程规划 - 所有写操作统一确认机制

### Performance Standards Check
- [x] 分页策略及索引规划 - MySQL复合索引，100条/页默认
- [x] API P95延迟目标<200ms - 查询优化和缓存策略
- [x] 连接池设计 - Prisma连接池配置
- [x] 幂等操作策略 - auditWrite封装确保操作幂等性

### Security & Audit Check
- [x] RBAC实现计划 - 中间件权限验证 (viewer/editor/admin)
- [x] 审计跟踪设计 - gm_audit表完整记录before/after/rollback/idempotency
- [x] 高风险操作二次确认 - 所有字段变更都需确认
- [x] 90天审计保留策略 - 数据归档和清理机制

## Project Structure

### Documentation (this feature)
```
specs/001-gm-baseinfo-module/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
# Web application structure
├── prisma/
│   ├── schema.prisma    # 数据库模型定义
│   ├── migrations/      # 数据库迁移文件
│   └── seed.js         # 初始数据种子
├── src/
│   ├── lib/
│   │   ├── db.ts           # Prisma客户端配置
│   │   ├── rbac.ts         # 权限控制中间件
│   │   ├── audit.ts        # 审计功能封装
│   │   ├── validators/
│   │   │   └── baseinfo.ts # Zod验证模式
│   │   └── utils/
│   │       └── bigint.ts   # BigInt处理工具
│   ├── app/
│   │   ├── layout.tsx      # 应用根布局
│   │   ├── api/baseinfo/
│   │   │   ├── route.ts    # GET列表, POST创建
│   │   │   └── [uin]/
│   │   │       └── route.ts # GET详情, PATCH更新, DELETE删除
│   │   ├── baseinfo/
│   │   │   ├── page.tsx    # BaseInfo列表页面
│   │   │   └── [uin]/
│   │   │       └── page.tsx # BaseInfo详情页面
│   ├── components/
│   │   ├── FieldVisibilityPanel.tsx # 字段可见性配置
│   │   ├── DiffDialog.tsx           # 差异对比对话框
│   │   └── AuditIdToast.tsx         # 审计编号提示
│   └── styles/
│       └── glass.css       # 液态玻璃样式定义
├── tests/
│   ├── unit/              # 单元测试
│   ├── integration/       # 集成测试
│   └── e2e/              # 端到端测试
├── .github/workflows/
│   └── ci.yml            # GitHub Actions CI配置
├── docs/
│   └── changelog.md      # 变更日志
├── .env.example          # 环境变量示例
└── README.md            # 项目说明文档
```

**Structure Decision**: Web应用结构 - Next.js App Router + API Routes架构

## Phase 0: Outline & Research

### Technical Research Decisions

#### Technology Stack Analysis
**Decision**: Next.js 14 + TypeScript + MySQL + Prisma
**Rationale**:
- Next.js 14 App Router提供现代化的全栈开发体验
- TypeScript严格模式符合代码质量要求
- MySQL稳定可靠，适合结构化数据存储
- Prisma提供类型安全的ORM，支持迁移和种子数据

#### UI Framework Selection
**Decision**: Tailwind CSS + shadcn/ui + next-themes
**Rationale**:
- Tailwind提供原子化CSS，便于实现液态玻璃效果
- shadcn/ui提供高质量React组件，符合设计系统要求
- next-themes无缝支持深/浅主题切换

#### Testing Strategy
**Decision**: Vitest + Playwright + GitHub Actions
**Rationale**:
- Vitest提供快速的单元测试执行
- Playwright覆盖关键E2E用户流程
- GitHub Actions自动化CI/CD管道

#### Database Design Approach
**Decision**: 主表+审计表分离设计
**Rationale**:
- Baseinfo表专注业务数据，优化查询性能
- gm_audit表专门记录审计信息，支持完整追溯
- 版本号字段支持乐观锁并发控制

**Output**: research.md with all technology decisions documented

## Phase 1: Design & Contracts

### Data Model Design

#### Core Entities
- **Baseinfo**: 玩家基础信息主表，包含17个业务字段+版本号
- **gm_audit**: 审计记录表，包含完整的操作追溯信息
- **Indexes**: 针对Uin、NickName、RegTime的查询优化索引

#### API Contracts
- **GET /api/baseinfo**: 分页搜索接口
- **POST /api/baseinfo**: 创建新玩家接口
- **GET /api/baseinfo/[uin]**: 获取玩家详情接口
- **PATCH /api/baseinfo/[uin]**: 更新玩家信息接口
- **DELETE /api/baseinfo/[uin]**: 删除玩家接口

#### Integration Points
- RBAC权限中间件集成
- 审计写入封装统一处理
- BigInt字段序列化转换
- 并发冲突检测机制

**Output**: data-model.md, /contracts/*, failing tests, quickstart.md

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- 从技术栈配置开始：TypeScript项目初始化
- 数据层任务：Prisma schema设计，迁移脚本，种子数据
- 业务逻辑层：服务类，验证器，工具函数
- API层：REST端点实现，中间件集成
- UI层：页面组件，交互逻辑，样式实现
- 测试任务：单元测试，集成测试，E2E测试覆盖

**Ordering Strategy**:
- TDD顺序：测试先行，实现跟进
- 依赖顺序：数据模型 → 业务逻辑 → API → UI
- 并行标记：独立文件的任务可并行执行

**Estimated Output**: 40-45个编号有序任务，涵盖完整技术栈实现

## Complexity Tracking
*No constitutional violations identified*

## Progress Tracking

**Phase Status**:
- [x] Phase 0: Research complete (/plan command)
- [x] Phase 1: Design complete (/plan command)
- [x] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS
- [x] All technical context clarified
- [x] No complexity deviations documented

---
*Based on Constitution v1.0.0 - See `/memory/constitution.md`*
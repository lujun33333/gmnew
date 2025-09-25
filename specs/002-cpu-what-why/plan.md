# Implementation Plan: 仪表盘 · 实时监控

**Branch**: `002-cpu-what-why` | **Date**: 2025-01-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-cpu-what-why/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path ✓
   → Found specification at C:\Users\lp\GM1NEW\specs\002-cpu-what-why\spec.md
2. Fill Technical Context (scan for NEEDS CLARIFICATION) ✓
   → Detect Project Type: web (frontend+backend detected from user requirements)
   → Set Structure Decision: Option 2 (Next.js web application structure)
3. Fill the Constitution Check section based on constitution document ✓
4. Evaluate Constitution Check section below ✓
   → No violations detected in initial assessment
   → Update Progress Tracking: Initial Constitution Check ✓
5. Execute Phase 0 → research.md ✓
   → All technical details provided by user, no NEEDS CLARIFICATION
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, CLAUDE.md ✓
7. Re-evaluate Constitution Check section ✓
   → No new violations detected after design
   → Update Progress Tracking: Post-Design Constitution Check ✓
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md) ✓
9. STOP - Ready for /tasks command ✓
```

## Summary
实时服务器监控仪表盘，为GM管理员提供服务器性能指标的实时监控界面。通过SSE推送技术，每秒更新CPU、内存、网络流量数据，每5秒更新在线玩家数量。采用Next.js框架，配合systeminformation库获取系统指标，支持跨平台运行和自动重连。

## Technical Context
**Language/Version**: TypeScript 5+ with Next.js 15
**Primary Dependencies**: Next.js, systeminformation, React 19, Tailwind CSS, shadcn/ui
**Storage**: 内存Map存储在线会话（首版），可扩展至Redis
**Testing**: Jest for unit tests, Playwright for E2E testing
**Target Platform**: Node.js服务器（Linux/Windows跨平台）
**Project Type**: web - Next.js全栈应用
**Performance Goals**: SSE推送延迟<1秒，API响应<200ms，心跳间隔5秒
**Constraints**: 无敏感数据传输，自动重连，仅文本数据传输
**Scale/Scope**: GM管理员工具，预期并发用户数10-50人

**User-provided Technical Details**:
- 依赖：systeminformation 读取网卡累计字节；Next.js API Routes 提供 SSE
- 在线人数：客户端每 5s 发送 /api/presence/heartbeat?sid=UUID；服务端 Map/Redis 统计（首版用内存 Map）
- 接口：/api/dashboard/sse（1s 推：cpu/mem/net/online），/api/dashboard/summary（今日注册数+在线数），/api/dashboard/speed（下行测速）
- 前端：/dashboard 布局含子菜单（概览/实时监控）；/dashboard/realtime 显示 4 张卡（上/下行、CPU、内存）
- 性能：SSE 仅文本；1s 推送；允许通过 NET_IFACE 指定网卡

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Code Quality Standards Check
- [x] TypeScript strict mode configuration verified (Next.js with strict TypeScript config)
- [x] ESLint and Prettier setup confirmed (Next.js standard setup)
- [x] Conventional commit format documented (继承项目现有约定)
- [x] Module single responsibility design planned (分离API、组件、服务层)
- [x] JSDoc documentation strategy defined (公共API和类型定义)

### Testing Requirements Check
- [x] Unit/Integration test strategy defined (API endpoints, service functions)
- [x] E2E testing plan for critical paths (监控页面加载、SSE连接、数据更新)
- [x] CI pipeline gates configured (继承现有lint/build/test配置)

### UX Consistency Check
- [x] Liquid glass UI design system planned (复用现有shadcn/ui + 液态玻璃风格)
- [x] Dark/light theme implementation strategy (继承现有主题系统)
- [x] Responsive design requirements documented (卡片式布局，移动端适配)
- [x] Field-level diff preview design (不适用于监控数据，实时数据无需diff)
- [x] Double confirmation flows planned (不适用于只读监控界面)

### Performance Standards Check
- [x] Pagination strategy with indexing plan (不适用于实时数据流)
- [x] API P95 latency targets under 200ms (SSE推送优化，内存缓存)
- [x] Connection pooling design (systeminformation库复用，避免频繁系统调用)
- [x] Idempotent operations strategy (心跳更新幂等，状态基于时间戳)

### Security & Audit Check
- [x] RBAC implementation plan (继承现有身份验证，仅已登录用户访问)
- [x] Audit trail design (监控访问日志，无敏感数据操作)
- [x] Double confirmation for high-risk operations (不适用于只读监控)
- [x] 90-day audit retention strategy (访问日志保留策略)

## Project Structure

### Documentation (this feature)
```
specs/002-cpu-what-why/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
# Next.js Web Application Structure
src/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx         # 仪表盘概览页
│   │   ├── realtime/
│   │   │   └── page.tsx     # 实时监控页
│   │   └── layout.tsx       # 仪表盘布局（子菜单）
│   └── api/
│       ├── dashboard/
│       │   ├── sse/
│       │   │   └── route.ts # SSE推送接口
│       │   ├── summary/
│       │   │   └── route.ts # 概览数据接口
│       │   └── speed/
│       │       └── route.ts # 测速接口
│       └── presence/
│           └── heartbeat/
│               └── route.ts # 心跳接口
├── components/
│   └── dashboard/
│       ├── RealtimeMonitor.tsx    # 实时监控组件
│       ├── ServerMetricCard.tsx   # 指标卡片组件
│       └── NetworkSpeedTest.tsx   # 网速测试组件
├── lib/
│   ├── services/
│   │   ├── system-monitor.ts      # 系统监控服务
│   │   └── presence-tracker.ts    # 在线状态跟踪
│   └── utils/
│       └── sse-client.ts          # SSE客户端工具
└── types/
    └── dashboard.ts               # 仪表盘类型定义

tests/
├── integration/
│   ├── dashboard-api.test.ts      # API集成测试
│   └── sse-connection.test.ts     # SSE连接测试
└── e2e/
    └── dashboard-monitoring.test.ts # 端到端测试
```

**Structure Decision**: Option 2 (Next.js Web Application) - 基于用户需求包含前端UI和后端API

## Phase 0: Outline & Research

**研究内容已由用户提供，无需额外研究**

所有技术栈和实现方案已在用户输入中明确指定：
- systeminformation库用于获取系统指标
- Next.js API Routes提供SSE推送
- 内存Map存储在线会话状态
- 特定API接口设计已确定
- 前端组件结构已规划

**Output**: research.md with consolidated technical decisions

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

**设计要点**：
1. **数据模型**：系统指标实体、网络接口实体、在线会话实体
2. **API合约**：SSE推送接口、心跳接口、概览数据接口
3. **合约测试**：每个API endpoint的请求/响应验证
4. **集成测试场景**：从用户故事提取的测试用例

**Output**: data-model.md, /contracts/*, failing tests, quickstart.md, CLAUDE.md

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- 基于Phase 1设计文档生成具体实现任务
- API接口 → 合约测试任务 + 实现任务
- 数据模型 → TypeScript类型定义任务
- 组件设计 → React组件实现任务
- SSE连接 → 客户端/服务端集成任务

**Ordering Strategy**:
- TDD顺序：测试先于实现
- 依赖顺序：类型定义 → 服务层 → API层 → UI组件
- 并行任务：独立的组件和API可并行开发

**Estimated Output**: 20-25个有序任务，包含SSE实现、系统监控集成、UI组件开发

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)
**Phase 4**: Implementation (execute tasks.md following constitutional principles)
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking
*Fill ONLY if Constitution Check has violations that must be justified*

无宪法违规需要记录。监控功能符合现有架构模式，复用液态玻璃UI设计系统，遵循性能和安全要求。

## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command) - research.md created
- [x] Phase 1: Design complete (/plan command) - data-model.md, contracts/, quickstart.md, CLAUDE.md created
- [x] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS
- [x] All NEEDS CLARIFICATION resolved
- [x] Complexity deviations documented (None required)

---
*Based on Constitution v1.0.0 - See `/.specify/memory/constitution.md`*
# Feature Specification: GM工具BaseInfo模块

**Feature Branch**: `001-gm-baseinfo-module`
**Created**: 2025-09-24
**Status**: Draft
**Input**: User description: "实现GM工具的baseinfo模块闭环，包括分页搜索、详情、创建、更新、删除等核心功能，具备完整的审计追溯能力"

## Execution Flow (main)
```
1. Parse user description from Input ✓
   → GM工具baseinfo模块完整CRUD功能需求明确
2. Extract key concepts from description ✓
   → 识别：运营人员、玩家数据管理、审计追溯、权限控制
3. For each unclear aspect: ✓
   → 所有关键功能点已明确，无需澄清标记
4. Fill User Scenarios & Testing section ✓
   → 运营人员管理玩家基础信息的完整流程已定义
5. Generate Functional Requirements ✓
   → 15项功能需求涵盖搜索、CRUD、审计、UI等方面
6. Identify Key Entities ✓
   → BaseInfo实体及Audit实体已定义
7. Run Review Checklist ✓
   → 通过业务价值和需求完整性检查
8. Return: SUCCESS (spec ready for planning)
```

---

## ⚡ Quick Guidelines
- ✅ Focus on WHAT users need and WHY
- ❌ Avoid HOW to implement (no tech stack, APIs, code structure)
- 👥 Written for business stakeholders, not developers

---

## User Scenarios & Testing *(mandatory)*

### Primary User Story
运营人员通过GM工具管理游戏玩家的基础信息。运营人员可以搜索特定玩家（通过Uin精确搜索或昵称模糊搜索），查看玩家详细信息，创建新玩家账户，更新玩家数据（如金币、经验等），以及在必要时删除玩家账户。所有数据变更操作在执行前必须显示差异预览并要求二次确认，执行后生成完整的审计记录和回滚脚本，确保操作可追溯和可撤销。

### Acceptance Scenarios
1. **Given** 运营人员登录GM工具，**When** 输入玩家Uin进行精确搜索，**Then** 系统返回匹配的玩家基础信息列表
2. **Given** 运营人员在搜索框输入昵称关键词，**When** 执行模糊搜索，**Then** 系统返回所有昵称包含关键词的玩家列表，支持分页显示
3. **Given** 运营人员选择某个玩家，**When** 点击查看详情，**Then** 系统显示完整的玩家基础信息，包括敏感字段的脱敏处理
4. **Given** 运营人员修改玩家金币数量，**When** 点击保存，**Then** 系统显示变更前后的差异对比，要求输入变更原因并确认
5. **Given** 运营人员确认变更，**When** 提交修改，**Then** 系统执行更新，生成审计记录和回滚SQL脚本，返回审计编号
6. **Given** 管理员权限用户，**When** 尝试删除玩家，**Then** 系统显示删除确认对话框，要求输入删除原因和二次确认

### Edge Cases
- 当搜索返回大量结果时，系统如何处理分页性能？
- 当多个运营人员同时修改同一玩家数据时，如何处理并发冲突？
- 当敏感字段（如SecPwd）需要重置时，如何确保安全性？
- 当审计记录达到90天保留期限时，如何处理数据归档？
- 当用户权限不足时，系统如何处理字段可见性控制？

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: 系统必须支持通过Uin进行精确搜索，返回匹配的玩家基础信息
- **FR-002**: 系统必须支持通过NickName进行模糊搜索，支持分页显示结果（默认每页100条记录，NickName允许重复）
- **FR-003**: 系统必须提供玩家基础信息的详细查看功能，敏感字段需脱敏显示
- **FR-004**: 系统必须支持创建新玩家账户，包括必填字段验证和默认值设置
- **FR-005**: 系统必须支持局部更新玩家信息（PATCH操作），支持字段级更新
- **FR-006**: 系统必须在任何字段变更前显示字段级差异预览，要求用户二次确认
- **FR-007**: 系统必须要求用户输入变更原因，作为审计记录的一部分
- **FR-008**: 系统必须为所有写操作生成审计记录，包含变更前后状态、回滚SQL、幂等键和变更原因
- **FR-009**: 系统必须为每个写操作返回唯一的审计编号，支持后续查询追溯
- **FR-010**: 系统必须支持玩家删除功能，仅对admin角色开放，需要二次确认
- **FR-011**: 系统必须实现基于角色的权限控制：viewer仅可查看自己资料，editor可查看和编辑他人信息，admin拥有全部权限包括删除
- **FR-012**: 系统必须支持字段和列的可见性配置，可按用户或角色进行个性化设置
- **FR-013**: 系统必须提供液态玻璃UI风格，支持深色和浅色主题切换
- **FR-014**: 系统必须确保所有界面响应式设计，适配不同屏幕尺寸
- **FR-015**: 系统必须保证审计记录至少90天的可追溯性，支持审计数据的查询和导出
- **FR-016**: 系统必须使用乐观锁机制防止并发编辑冲突，基于版本号检测数据变更冲突

### Key Entities *(include if feature involves data)*
- **BaseInfo**: 玩家基础信息实体，包含Uin（主键）、昵称（允许重复）、性别、经验、金币等核心属性。RegTime为只读字段，SecPwd为敏感字段仅支持重置操作。包含版本号字段用于乐观锁并发控制。支持字段级的可见性控制和更新权限管理。
- **AuditRecord**: 审计记录实体，记录所有BaseInfo的变更操作。包含操作前后状态快照、生成的回滚SQL脚本、操作幂等键、变更原因、操作人员和时间戳等关键信息，确保操作的完整追溯。

---

## Clarifications

### Session 2025-09-24
- Q: NickName字段唯一性约束如何处理？ → A: 允许重复，通过Uin区分同名用户
- Q: 大额金币变更的阈值标准是多少？ → A: 所有字段变更都需要二次确认
- Q: 并发编辑冲突的解决机制是什么？ → A: 乐观锁，基于版本号检测冲突
- Q: RBAC角色的具体权限边界如何划分？ → A: viewer只能查看自己资料，无其他操作权限
- Q: 分页查询的默认页面大小应该设置为多少？ → A: 每页100条记录

---

## Review & Acceptance Checklist
*GATE: Automated checks run during main() execution*

### Content Quality
- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

### Requirement Completeness
- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

---

## Execution Status
*Updated by main() during processing*

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [x] Review checklist passed

---
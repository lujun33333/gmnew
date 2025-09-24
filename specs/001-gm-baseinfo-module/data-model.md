# Data Model: GM工具BaseInfo模块

**Feature**: BaseInfo模块数据设计
**Design Date**: 2025-09-24

## Core Entities

### Baseinfo 实体
玩家基础信息主表，存储所有玩家的核心数据。

#### 字段定义
```typescript
interface Baseinfo {
  uin: number;              // 玩家唯一标识符 (Primary Key)
  nickname: string;         // 玩家昵称，最大255字符，允许重复
  gender: number;           // 性别 (0=男, 1=女)
  experience: number;       // 经验值，非负整数
  superMoney: bigint;       // 超级金币，大整数类型
  money: number;            // 普通金币，整数类型
  curHonor: number;         // 当前荣誉值
  charm: number;            // 魅力值
  danceExp: number;         // 舞蹈经验
  coupons: number;          // 代金券数量
  regTime: number;          // 注册时间，Unix时间戳
  signature?: string;       // 个性签名，可选字段
  bugletTalk?: number;      // 业务字段，可选
  secPwd?: string;          // 安全密码，敏感字段
  secPwdStatus?: number;    // 安全密码状态 (0=关闭, 1=开启)
  speclEffect?: number;     // 特效设置 (0=关闭, 1=开启)
  qq?: string;              // QQ号，可选字段
  version: bigint;          // 版本号，用于乐观锁控制
  createdAt: Date;          // 创建时间
  updatedAt: Date;          // 更新时间
}
```

#### 数据约束
- **主键**: `uin` 自增主键
- **唯一索引**: 无（nickname允许重复）
- **非空约束**: `uin`, `nickname`, `gender`, `experience`, `superMoney`, `money`, `curHonor`, `charm`, `danceExp`, `coupons`, `regTime`, `version`
- **默认值**:
  - `gender: 0`
  - `experience: 0`
  - `superMoney: 0n`
  - `money: 30`
  - `curHonor: 0`
  - `charm: 0`
  - `danceExp: 0`
  - `coupons: 0`
  - `secPwdStatus: 0`
  - `speclEffect: 0`
  - `version: 0n`

#### 验证规则
- **nickname**: 1-255字符，支持中英文和emoji，包含敏感词检测
- **gender**: 枚举值 0 或 1
- **数值字段**: 所有数值字段必须 >= 0
- **qq**: 5-15位数字格式
- **signature**: 最大255字符，支持特殊字符和emoji
- **regTime**: 只读字段，创建时设置为当前时间戳

### GmAudit 实体
审计记录表，记录所有对Baseinfo的操作历史。

#### 字段定义
```typescript
interface GmAudit {
  id: bigint;                    // 审计记录ID (Primary Key, 自增)
  operatorId: string;           // 操作员ID
  role: AuditRole;              // 操作员角色
  action: AuditAction;          // 操作类型
  module: string;               // 模块名称，固定为 "baseinfo"
  targetUin: number;            // 目标玩家Uin
  reason: string;               // 变更原因
  beforeJson: Record<string, unknown>; // 变更前数据快照
  afterJson: Record<string, unknown>;  // 变更后数据快照
  rollbackSql: string;          // 回滚SQL脚本
  idempotencyKey: string;       // 幂等键
  ip: string;                   // 客户端IP地址
  userAgent: string;            // 客户端User-Agent
  createdAt: Date;              // 审计记录创建时间
}
```

#### 枚举定义
```typescript
enum AuditRole {
  VIEWER = 'viewer',
  EDITOR = 'editor',
  ADMIN = 'admin'
}

enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE'
}
```

#### 数据约束
- **主键**: `id` 自增主键
- **外键**: `targetUin` 关联 `baseinfo.uin`
- **索引**:
  - `idx_gm_audit_target_uin` on `targetUin`
  - `idx_gm_audit_created_at` on `createdAt`
  - `idx_gm_audit_operator` on `operatorId`
- **非空约束**: 所有字段都不可为空

## Database Schema (Prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model Baseinfo {
  uin           Int      @id @default(autoincrement())
  nickname      String   @db.VarChar(255)
  gender        Int      @default(0)
  experience    Int      @default(0)
  superMoney    BigInt   @default(0)
  money         Int      @default(30)
  curHonor      Int      @default(0)
  charm         Int      @default(0)
  danceExp      Int      @default(0)
  coupons       Int      @default(0)
  regTime       Int
  signature     String?  @db.VarChar(255)
  bugletTalk    Int?
  secPwd        String?  @db.VarChar(255)
  secPwdStatus  Int?     @default(0)
  speclEffect   Int?     @default(0)
  qq            String?  @db.VarChar(255)
  version       BigInt   @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  // 审计记录关联
  auditRecords GmAudit[] @relation("BaseinfoAudit")

  // 索引定义
  @@index([nickname], map: "idx_baseinfo_nickname")
  @@index([regTime], map: "idx_baseinfo_regtime")
  @@index([nickname, regTime], map: "idx_baseinfo_search")

  @@map("baseinfo")
}

model GmAudit {
  id             BigInt   @id @default(autoincrement())
  operatorId     String   @db.VarChar(50)
  role           String   @db.VarChar(20)
  action         String   @db.VarChar(20)
  module         String   @db.VarChar(50) @default("baseinfo")
  targetUin      Int
  reason         String   @db.Text
  beforeJson     Json
  afterJson      Json
  rollbackSql    String   @db.Text
  idempotencyKey String   @db.VarChar(64)
  ip             String   @db.VarChar(45)
  userAgent      String   @db.Text
  createdAt      DateTime @default(now())

  // 关联关系
  baseinfo Baseinfo @relation("BaseinfoAudit", fields: [targetUin], references: [uin])

  // 索引定义
  @@index([targetUin], map: "idx_gm_audit_target_uin")
  @@index([createdAt], map: "idx_gm_audit_created_at")
  @@index([operatorId], map: "idx_gm_audit_operator")
  @@index([idempotencyKey], map: "idx_gm_audit_idempotency")

  @@map("gm_audit")
}
```

## 索引策略

### 主要查询索引
1. **搜索优化索引**:
   - `idx_baseinfo_nickname`: 昵称模糊搜索
   - `idx_baseinfo_regtime`: 注册时间排序
   - `idx_baseinfo_search`: 昵称+时间复合索引

2. **审计查询索引**:
   - `idx_gm_audit_target_uin`: 玩家审计记录查询
   - `idx_gm_audit_created_at`: 时间范围查询
   - `idx_gm_audit_operator`: 操作员记录查询
   - `idx_gm_audit_idempotency`: 幂等键唯一性检查

### 性能优化策略
- 分页查询使用游标分页（基于uin主键）
- 模糊搜索使用前缀匹配优化
- 审计记录定期归档，保持主表性能

## 数据关系图

```
┌─────────────────┐         ┌─────────────────┐
│    Baseinfo     │         │    GmAudit      │
├─────────────────┤         ├─────────────────┤
│ uin (PK)        │◄────────┤ targetUin (FK)  │
│ nickname        │         │ id (PK)         │
│ gender          │         │ operatorId      │
│ experience      │         │ role            │
│ superMoney      │         │ action          │
│ money           │         │ module          │
│ curHonor        │         │ reason          │
│ charm           │         │ beforeJson      │
│ danceExp        │         │ afterJson       │
│ coupons         │         │ rollbackSql     │
│ regTime         │         │ idempotencyKey  │
│ signature       │         │ ip              │
│ bugletTalk      │         │ userAgent       │
│ secPwd          │         │ createdAt       │
│ secPwdStatus    │         └─────────────────┘
│ speclEffect     │
│ qq              │
│ version         │
│ createdAt       │
│ updatedAt       │
└─────────────────┘
```

## 状态转换图

### Baseinfo生命周期
```
[创建] → [正常使用] → [可能被编辑] → [可能被删除]
   ↓         ↓              ↓             ↓
 生成审计   定期操作      生成审计     生成审计+软删除
```

### 版本控制机制
```
读取数据 → 用户修改 → 提交更新 → 检查版本号 → 更新成功/失败
   ↓          ↓          ↓           ↓            ↓
version: n → 客户端编辑 → 包含version → 比对数据库 → version: n+1
```

## 数据迁移策略

### 初始化脚本
1. **创建表结构**: Prisma迁移文件自动生成
2. **创建索引**: 优化查询性能的复合索引
3. **种子数据**: 测试用的基础数据集
4. **权限设置**: 数据库用户权限配置

### 向后兼容性
- 新增字段使用默认值或可空约束
- 数据类型变更通过中间字段过渡
- 索引添加使用在线DDL避免锁表
- 审计记录向后兼容JSON格式

---
**Design Status**: Complete ✓
**Next Phase**: API Contracts & Quickstart
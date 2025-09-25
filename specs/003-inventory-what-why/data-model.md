# 数据模型：玩家背包（Inventory）

**生成时间**: 2025-09-25
**阶段**: Phase 1 - 数据模型设计

## 核心实体

### 玩家(Player)
**用途**: 代表拥有背包道具的游戏玩家
**来源**: 现有玩家管理系统

```typescript
interface Player {
  uin: number;          // Primary key - player unique identifier
  // Other player fields managed elsewhere
}
```

**验证规则**:
- `uin` 必须为正整数
- 背包操作前玩家必须在系统中存在

**关系**:
- 与InventoryItem的一对多关系

### 背包道具(InventoryItem)
**用途**: 玩家拥有的单个道具实例
**表名**: `player_inventory` (或类似的遗留命名)

```typescript
interface InventoryItem {
  id: string;                              // Primary key - UUID
  uin: number;                             // Foreign key to Player
  itemId: number;                          // References ItemDefinition
  itemNum: number;                         // Quantity owned
  availPeriod: number;                     // Availability period (Unix timestamp)
  status: number;                          // Item status code
  obtainTime: number;                      // When obtained (Unix timestamp)
  itemType: number;                        // Item category/type
  warehouse: number;                       // Storage location
  currentEquipColorationPlanId: number;    // Equipment coloration plan
  otherAttribute: string;                  // JSON string for additional attributes

  // Audit fields
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;                       // GM user ID
  updatedBy: string;                       // GM user ID
}
```

**验证规则**:
- `itemId` 必须引用有效的ItemDefinition
- `itemNum` 必须为非负整数 (>= 0)
- `availPeriod` 必须为有效Unix时间戳或0表示永久
- `obtainTime` 必须为有效Unix时间戳
- `otherAttribute` 必须为有效JSON字符串或空
- 增量操作不能导致负数`itemNum`

**关系**:
- 与Player的多对一关系 (通过 `uin`)
- 与ItemDefinition的多对一关系 (通过 `itemId`)
- 与AuditLog的一对多关系

**索引**:
- 主键: `id`
- 唯一: `(uin, itemId)` 防止重复
- 性能: `uin`, `itemType`, `status`, `obtainTime`

### 道具定义(ItemDefinition)
**用途**: 定义道具属性和名称的主数据
**表名**: `itemallnew` (现有遗留表)

```typescript
interface ItemDefinition {
  itemId: number;           // Primary key @map("Itemid")
  itemName: string;         // Display name @map("ItemName")
  description?: string;     // Item description
  category?: string;        // Item category
  // Other item metadata fields from legacy schema
}
```

**验证规则**:
- `itemId` 必须为正整数
- `itemName` 显示用途必填

**关系**:
- 与InventoryItem的一对多关系

**注意**: 此表存在于遗留系统中，本功能为只读

### 审计日志(AuditLog)
**用途**: 所有背包修改的不可变记录
**表名**: `gm_audit`

```typescript
interface AuditLog {
  auditId: string;          // Primary key - UUID
  entityType: string;       // "inventory_item"
  entityId: string;         // InventoryItem.id
  operation: string;        // "CREATE" | "UPDATE" | "DELETE"

  // Change tracking
  beforeState: string;      // JSON snapshot before change
  afterState: string;       // JSON snapshot after change
  rollbackSql: string;      // SQL to reverse operation

  // Operation context
  operatorId: string;       // GM user performing operation
  operatorRole: string;     // "viewer" | "editor" | "admin"
  reason?: string;          // Required for DELETE operations
  idempotencyKey: string;   // Prevents duplicate operations

  // Metadata
  timestamp: Date;          // When operation occurred
  ipAddress?: string;       // Source IP
  userAgent?: string;       // Client information
}
```

**验证规则**:
- `auditId` 必须为唯一UUID
- `entityId` 必须引用有效的InventoryItem
- `operation` 必须为有效枚举值
- `beforeState` 和 `afterState` 必须为有效JSON
- `rollbackSql` 必须为有效的操作逆转SQL
- `operation` 为"DELETE"时 `reason` 必填
- `timestamp` 默认为当前时间

**关系**:
- 与InventoryItem的多对一关系 (通过 `entityId`)

**索引**:
- 主键: `auditId`
- 性能: `entityId`, `timestamp`, `operatorId`
- 保留: 90天后自动清理

## 实体状态迁移

### 背包道具生命周期
```
[NEW] --create--> [ACTIVE]
[ACTIVE] --update--> [ACTIVE]
[ACTIVE] --delete--> [DELETED]
[DELETED] --rollback--> [ACTIVE]
```

**状态规则**:
- CREATE: 新道具，数量为正
- UPDATE: 修改属性，调整数量(增量操作)
- DELETE: 从玩家背包移除(仅admin)
- ROLLBACK: 从审计跟踪恢复

### 数量增量操作
```typescript
interface QuantityDelta {
  itemId: number;
  delta: number;        // Can be positive or negative
  reason?: string;      // Optional context
}
```

**增量规则**:
- 正增量: 添加到现有数量
- 负增量: 从现有数量中减去
- 结果必须 >= 0 (防止负数量)
- 增量为0无操作(记录但无变更)

## 数据库Schema考虑

### Prisma Schema映射
```prisma
model InventoryItem {
  id                              String @id @default(uuid())
  uin                            Int
  itemId                         Int    @map("Itemid")
  itemNum                        Int    @map("ItemNum")
  availPeriod                    Int    @map("AvailPeriod")
  status                         Int    @map("Status")
  obtainTime                     Int    @map("ObtainTime")
  itemType                       Int    @map("ItemType")
  warehouse                      Int    @map("WareHouse")
  currentEquipColorationPlanId   Int    @map("CurrentEquipColorationPlanId")
  otherAttribute                 String @map("OtherAttribute") @default("")

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  createdBy String
  updatedBy String

  // Relations
  itemDefinition ItemDefinition @relation(fields: [itemId], references: [itemId])
  auditLogs      AuditLog[]

  @@unique([uin, itemId])
  @@index([uin])
  @@index([itemType])
  @@index([status])
  @@index([obtainTime])
  @@map("player_inventory")
}

model ItemDefinition {
  itemId      Int    @id @map("Itemid")
  itemName    String @map("ItemName")
  description String @default("") @map("Description")

  inventoryItems InventoryItem[]

  @@map("itemallnew")
}

model AuditLog {
  auditId        String @id @default(uuid())
  entityType     String @default("inventory_item")
  entityId       String
  operation      String
  beforeState    String @db.Text
  afterState     String @db.Text
  rollbackSql    String @db.Text
  operatorId     String
  operatorRole   String
  reason         String?
  idempotencyKey String @unique
  timestamp      DateTime @default(now())
  ipAddress      String?
  userAgent      String?

  inventoryItem InventoryItem? @relation(fields: [entityId], references: [id])

  @@index([entityId])
  @@index([timestamp])
  @@index([operatorId])
  @@map("gm_audit")
}
```

### 性能考虑
- `(uin, itemType)` 复合索引用于过滤列表
- `obtainTime` 单独索引用于时间排序
- 审计日志按时间戳分区，90天保留
- 连接池配置用于并发GM操作

### 数据一致性
- 数量更新的原子操作
- 外键约束确保引用完整性
- 不可变审计日志防止篡改
- 幂等键防止重复操作

## 校验Schema (Zod)

```typescript
// API请求校验
export const CreateInventoryItemSchema = z.object({
  itemId: z.number().positive(),
  itemNum: z.number().nonnegative(),
  availPeriod: z.number().nonnegative().default(0),
  status: z.number().nonnegative().default(1),
  itemType: z.number().nonnegative(),
  warehouse: z.number().nonnegative().default(0),
  currentEquipColorationPlanId: z.number().nonnegative().default(0),
  otherAttribute: z.string().default("")
});

export const UpdateInventoryItemSchema = z.object({
  itemNum: z.number().optional(),           // Direct assignment
  itemNumDelta: z.number().optional(),      // Delta operation
  availPeriod: z.number().nonnegative().optional(),
  status: z.number().nonnegative().optional(),
  warehouse: z.number().nonnegative().optional(),
  currentEquipColorationPlanId: z.number().nonnegative().optional(),
  otherAttribute: z.string().optional()
}).refine(data =>
  !(data.itemNum !== undefined && data.itemNumDelta !== undefined),
  { message: "Cannot specify both itemNum and itemNumDelta" }
);

export const DeleteInventoryItemSchema = z.object({
  reason: z.string().min(1, "Deletion reason is required")
});
```

## Phase 1 数据模型状态

✅ **核心实体已识别和设计**
✅ **验证规则已定义**
✅ **关系已映射**
✅ **状态迁移已文档化**
✅ **数据库schema已规划**
✅ **性能索引已识别**
✅ **审计跟踪结构已完成**

**准备生成API契约**
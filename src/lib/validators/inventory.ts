import { z } from 'zod';

// Base schemas for common field validations
const UinSchema = z.number().int().positive('UIN 必须为正整数');
const ItemIdSchema = z.number().int().positive('道具ID 必须为正整数');
const ItemNumSchema = z.number().int().nonnegative('道具数量不能为负数');
const TimestampSchema = z.number().int().nonnegative('时间戳必须为非负整数');
const AvailPeriodSchema = z.number().int().min(-1, '有效期必须为 -1（永久）或正整数时间戳');

// Create inventory item schema
export const CreateInventoryItemSchema = z.object({
  uin: UinSchema,
  itemId: ItemIdSchema,
  itemNum: ItemNumSchema.default(1),
  availPeriod: AvailPeriodSchema.default(-1),
  status: z.number().int().nonnegative('状态值必须为非负整数').default(0),
  itemType: z.number().int().nonnegative('道具类型必须为非负整数').optional(),
  warehouse: z.number().int().nonnegative('仓库ID必须为非负整数').default(0),
  currentEquipColorationPlanId: z.number().int().nonnegative().optional(),
  otherAttribute: z.string().default(''),
  reason: z.string().min(1, '操作原因不能为空').optional()
});

// Update inventory item schema with delta logic
export const UpdateInventoryItemSchema = z.object({
  // Delta or direct assignment for itemNum (mutually exclusive)
  itemNum: ItemNumSchema.optional(),
  itemNumDelta: z.number().int('增量必须为整数').optional(),

  // Other updatable fields
  availPeriod: AvailPeriodSchema.optional(),
  status: z.number().int().nonnegative('状态值必须为非负整数').optional(),
  warehouse: z.number().int().nonnegative('仓库ID必须为非负整数').optional(),
  currentEquipColorationPlanId: z.number().int().nonnegative().optional(),
  otherAttribute: z.string().optional(),

  // Audit fields
  reason: z.string().min(1, '操作原因不能为空').optional()
}).refine(
  (data) => !(data.itemNum !== undefined && data.itemNumDelta !== undefined),
  {
    message: '不能同时指定 itemNum 和 itemNumDelta',
    path: ['itemNumDelta']
  }
).refine(
  (data) => {
    // Ensure at least one field is being updated
    const fields = ['itemNum', 'itemNumDelta', 'availPeriod', 'status', 'warehouse', 'currentEquipColorationPlanId', 'otherAttribute'];
    return fields.some(field => data[field as keyof typeof data] !== undefined);
  },
  {
    message: '至少需要更新一个字段',
    path: ['itemNum']
  }
);

// Delete inventory item schema (requires reason)
export const DeleteInventoryItemSchema = z.object({
  reason: z.string().min(1, '删除原因是必需的')
});

// Query parameters schema for listing inventory items
export const InventoryQuerySchema = z.object({
  // Pagination
  page: z.coerce.number().int().positive('页码必须为正整数').default(1),
  limit: z.coerce.number().int().positive('每页条数必须为正整数').max(100, '每页最多100条').default(20),

  // Sorting
  sortBy: z.enum(['obtainTime', 'itemNum', 'status', 'itemId']).default('obtainTime'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),

  // Filtering
  itemType: z.coerce.number().int().nonnegative().optional(),
  status: z.coerce.number().int().nonnegative().optional(),
  warehouse: z.coerce.number().int().nonnegative().optional(),
  itemName: z.string().trim().optional(),

  // Date range filtering
  obtainTimeFrom: z.coerce.number().int().nonnegative('开始时间必须为非负整数').optional(),
  obtainTimeTo: z.coerce.number().int().nonnegative('结束时间必须为非负整数').optional(),

  // Quantity filtering
  itemNumMin: z.coerce.number().int().nonnegative().optional(),
  itemNumMax: z.coerce.number().int().nonnegative().optional()
}).refine(
  (data) => !data.obtainTimeFrom || !data.obtainTimeTo || data.obtainTimeFrom <= data.obtainTimeTo,
  {
    message: '开始时间不能晚于结束时间',
    path: ['obtainTimeTo']
  }
).refine(
  (data) => !data.itemNumMin || !data.itemNumMax || data.itemNumMin <= data.itemNumMax,
  {
    message: '最小数量不能大于最大数量',
    path: ['itemNumMax']
  }
);

// UIN parameter schema for route parameters
export const UinParamSchema = z.object({
  uin: z.string().regex(/^\d+$/, 'UIN 必须为数字').transform(Number).pipe(UinSchema)
});

// Item ID parameter schema for route parameters
export const ItemIdParamSchema = z.object({
  itemId: z.string().regex(/^\d+$/, '道具ID 必须为数字').transform(Number).pipe(ItemIdSchema)
});

// Combined route parameters schema
export const InventoryParamsSchema = UinParamSchema.merge(ItemIdParamSchema);

// Batch operations schema
export const BatchUpdateSchema = z.object({
  items: z.array(
    z.object({
      itemId: ItemIdSchema,
      itemNumDelta: z.number().int('增量必须为整数')
    })
  ).min(1, '至少需要一个操作项').max(50, '批量操作最多支持50个项目'),
  reason: z.string().min(1, '批量操作原因不能为空')
}).refine(
  (data) => {
    // Check for duplicate itemIds
    const itemIds = data.items.map(item => item.itemId);
    const uniqueItemIds = new Set(itemIds);
    return itemIds.length === uniqueItemIds.size;
  },
  {
    message: '批量操作中不能包含重复的道具ID',
    path: ['items']
  }
);

// Audit log query schema
export const AuditLogQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
  entityUin: UinSchema.optional(),
  entityItemId: ItemIdSchema.optional(),
  operation: z.enum(['CREATE', 'UPDATE', 'DELETE']).optional(),
  operatorId: z.string().min(1).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional()
}).refine(
  (data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo,
  {
    message: '开始日期不能晚于结束日期',
    path: ['dateTo']
  }
);

// Export types for TypeScript integration
export type CreateInventoryItemInput = z.infer<typeof CreateInventoryItemSchema>;
export type UpdateInventoryItemInput = z.infer<typeof UpdateInventoryItemSchema>;
export type DeleteInventoryItemInput = z.infer<typeof DeleteInventoryItemSchema>;
export type InventoryQueryInput = z.infer<typeof InventoryQuerySchema>;
export type UinParamInput = z.infer<typeof UinParamSchema>;
export type ItemIdParamInput = z.infer<typeof ItemIdParamSchema>;
export type InventoryParamsInput = z.infer<typeof InventoryParamsSchema>;
export type BatchUpdateInput = z.infer<typeof BatchUpdateSchema>;
export type AuditLogQueryInput = z.infer<typeof AuditLogQuerySchema>;

// Helper function to validate delta operations won't create negative quantities
export const validateItemNumDelta = (currentItemNum: number, delta: number): boolean => {
  const newQuantity = currentItemNum + delta;
  return newQuantity >= 0;
};

// Helper function to format validation errors for API responses
export const formatValidationErrors = (error: z.ZodError): { field: string; message: string }[] => {
  return error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message
  }));
};
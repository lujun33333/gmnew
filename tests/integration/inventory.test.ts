/**
 * Inventory Integration Tests
 * 测试背包管理的核心业务逻辑集成
 */

import {
  CreateInventoryItemSchema,
  UpdateInventoryItemSchema,
  DeleteInventoryItemSchema,
  InventoryQuerySchema,
  validateItemNumDelta
} from '../../src/lib/validators/inventory'

import {
  auditInventoryWrite,
  getCurrentInventoryState,
  InventoryAuditOptions
} from '../../src/lib/audit-inventory'

// Mock database
jest.mock('../../src/lib/db', () => ({
  db: {
    auditLog: {
      findUnique: jest.fn(),
      create: jest.fn()
    },
    $queryRawUnsafe: jest.fn(),
    $executeRawUnsafe: jest.fn()
  }
}))
jest.mock('uuid', () => ({ v4: () => 'test-integration-audit-uuid' }))

import { db } from '../../src/lib/db'
const mockDb = db as jest.Mocked<typeof db>

describe('Inventory Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Schema Integration with Audit System', () => {
    it('should validate and audit item creation workflow', async () => {
      // 1. Validate creation data
      const createData = {
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        itemType: 1,
        warehouse: 0,
        reason: '添加新道具'
      }

      const validationResult = CreateInventoryItemSchema.safeParse(createData)
      expect(validationResult.success).toBe(true)

      if (!validationResult.success) return

      // 2. Setup audit system
      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-integration-audit-uuid' })

      // 3. Execute operation with audit
      const mockOperation = jest.fn().mockResolvedValue({
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        created: true
      })

      const auditOptions: InventoryAuditOptions = {
        entityUin: validationResult.data.uin,
        entityItemId: validationResult.data.itemId,
        operation: 'CREATE',
        operatorId: 'test-admin',
        operatorRole: 'admin',
        reason: validationResult.data.reason || '创建道具'
      }

      const result = await auditInventoryWrite(mockOperation, auditOptions)

      expect(result).toEqual({
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        created: true,
        auditId: 'test-integration-audit-uuid'
      })

      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          auditId: 'test-integration-audit-uuid',
          entityType: 'inventory_item',
          entityUin: 12345,
          entityItemId: 1001,
          operation: 'CREATE',
          operatorId: 'test-admin',
          operatorRole: 'admin'
        })
      })
    })

    it('should validate and audit item update with delta workflow', async () => {
      // 1. Validate update data with delta
      const updateData = {
        itemNumDelta: 5,
        status: 2,
        reason: 'GM 调整数量和状态'
      }

      const validationResult = UpdateInventoryItemSchema.safeParse(updateData)
      expect(validationResult.success).toBe(true)

      if (!validationResult.success) return

      // 2. Check current item state
      const currentState = {
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        status: 1,
        availPeriod: 999999999
      }

      mockDb.$queryRawUnsafe.mockResolvedValue([{
        Uin: 12345,
        Itemid: 1001,
        ItemNum: 10,
        Status: 1,
        AvailPeriod: 999999999,
        ObtainTime: '2025-09-26T08:00:00.000Z',
        OtherAttribute: '{}',
        ItemType: 1,
        WareHouse: 0,
        CurrentEquipColorationPlanId: null
      }])

      const itemState = await getCurrentInventoryState(12345, 1001)
      expect(itemState).toBeDefined()

      // 3. Validate delta operation
      const isValidDelta = validateItemNumDelta(currentState.itemNum, validationResult.data.itemNumDelta!)
      expect(isValidDelta).toBe(true)

      // 4. Setup audit system
      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-integration-audit-uuid' })

      // 5. Execute operation with audit
      const newQuantity = currentState.itemNum + validationResult.data.itemNumDelta!
      const mockOperation = jest.fn().mockResolvedValue({
        uin: 12345,
        itemId: 1001,
        itemNum: newQuantity,
        status: validationResult.data.status,
        updated: true
      })

      const auditOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'UPDATE',
        beforeState: currentState,
        afterState: {
          itemNum: newQuantity,
          status: validationResult.data.status
        },
        operatorId: 'test-admin',
        operatorRole: 'admin',
        reason: validationResult.data.reason
      }

      const result = await auditInventoryWrite(mockOperation, auditOptions)

      expect(result).toEqual({
        uin: 12345,
        itemId: 1001,
        itemNum: 15, // 10 + 5
        status: 2,
        updated: true,
        auditId: 'test-integration-audit-uuid'
      })

      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          operation: 'UPDATE',
          beforeState: JSON.stringify(currentState),
          rollbackSql: expect.stringContaining('UPDATE item SET')
        })
      })
    })

    it('should prevent invalid delta operations', async () => {
      // 1. Test delta that would create negative quantity
      const invalidUpdateData = {
        itemNumDelta: -15, // Current is 10, so this would make -5
        reason: '扣除过多道具'
      }

      const validationResult = UpdateInventoryItemSchema.safeParse(invalidUpdateData)
      expect(validationResult.success).toBe(true)

      // 2. Check delta validation fails
      const currentQuantity = 10
      const isValidDelta = validateItemNumDelta(currentQuantity, invalidUpdateData.itemNumDelta)
      expect(isValidDelta).toBe(false)

      // This should be caught by business logic before reaching the audit system
    })

    it('should validate and audit item deletion workflow', async () => {
      // 1. Validate deletion data
      const deleteData = {
        reason: '违规道具删除'
      }

      const validationResult = DeleteInventoryItemSchema.safeParse(deleteData)
      expect(validationResult.success).toBe(true)

      if (!validationResult.success) return

      // 2. Get current item state for rollback
      const currentState = {
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        status: 1,
        availPeriod: 999999999,
        obtainTime: new Date('2025-09-26T08:00:00.000Z'),
        otherAttribute: '{}',
        itemType: 1,
        warehouse: 0
      }

      // 3. Setup audit system
      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-integration-audit-uuid' })

      // 4. Execute deletion with audit
      const mockOperation = jest.fn().mockResolvedValue({ deleted: true })

      const auditOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'DELETE',
        beforeState: currentState,
        operatorId: 'test-admin',
        operatorRole: 'admin',
        reason: validationResult.data.reason
      }

      const result = await auditInventoryWrite(mockOperation, auditOptions)

      expect(result).toEqual({
        deleted: true,
        auditId: 'test-integration-audit-uuid'
      })

      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          operation: 'DELETE',
          beforeState: JSON.stringify(currentState),
          rollbackSql: expect.stringContaining('INSERT INTO item')
        })
      })
    })
  })

  describe('Query Parameter Integration', () => {
    it('should validate complex query parameters for inventory listing', async () => {
      const queryData = {
        page: '2',
        limit: '50',
        sortBy: 'itemNum',
        sortOrder: 'desc',
        itemType: '1',
        status: '1',
        warehouse: '0',
        itemName: 'test item',
        itemNumMin: '10',
        itemNumMax: '100',
        obtainTimeFrom: '1000000000',
        obtainTimeTo: '2000000000'
      }

      const result = InventoryQuerySchema.safeParse(queryData)
      expect(result.success).toBe(true)

      if (!result.success) return

      expect(result.data.page).toBe(2)
      expect(result.data.limit).toBe(50)
      expect(result.data.sortBy).toBe('itemNum')
      expect(result.data.sortOrder).toBe('desc')
      expect(result.data.itemType).toBe(1)
      expect(result.data.status).toBe(1)
      expect(result.data.warehouse).toBe(0)
      expect(result.data.itemName).toBe('test item')
      expect(result.data.itemNumMin).toBe(10)
      expect(result.data.itemNumMax).toBe(100)
      expect(result.data.obtainTimeFrom).toBe(1000000000)
      expect(result.data.obtainTimeTo).toBe(2000000000)
    })

    it('should enforce business rules across validation and audit', async () => {
      // Test that validation catches issues before they reach audit
      const invalidData = {
        uin: -1, // Invalid UIN
        itemId: 0, // Invalid itemId
        itemNum: -5 // Invalid quantity
      }

      const result = CreateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)

      if (result.success) return

      // Should have multiple validation errors
      expect(result.error.errors.length).toBeGreaterThan(1)

      const errorFields = result.error.errors.map(err => err.path.join('.'))
      expect(errorFields).toContain('uin')
      expect(errorFields).toContain('itemId')
      expect(errorFields).toContain('itemNum')
    })
  })

  describe('Concurrent Operations and Idempotency', () => {
    it('should handle duplicate idempotency keys', async () => {
      const existingAudit = { auditId: 'existing-audit-uuid' }
      mockDb.auditLog.findUnique.mockResolvedValue(existingAudit)

      const mockOperation = jest.fn()

      const auditOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'CREATE',
        operatorId: 'test-admin',
        operatorRole: 'admin',
        reason: '测试重复操作',
        idempotencyKey: 'duplicate-key'
      }

      await expect(auditInventoryWrite(mockOperation, auditOptions))
        .rejects.toThrow('操作已存在，幂等键重复')

      expect(mockOperation).not.toHaveBeenCalled()
    })

    it('should generate consistent idempotency keys', async () => {
      const originalDateNow = Date.now
      const mockTimestamp = 1695715200000

      Date.now = jest.fn(() => mockTimestamp)

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-uuid' })

      const mockOperation = jest.fn().mockResolvedValue({ success: true })

      const auditOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'CREATE',
        operatorId: 'test-admin',
        operatorRole: 'admin',
        reason: '测试幂等键'
      }

      await auditInventoryWrite(mockOperation, auditOptions)

      expect(mockDb.auditLog.findUnique).toHaveBeenCalledWith({
        where: { idempotencyKey: `CREATE_12345_1001_${mockTimestamp}` }
      })

      Date.now = originalDateNow
    })
  })

  describe('Database State Management', () => {
    it('should handle getCurrentInventoryState with field mapping', async () => {
      const mockDbResult = [{
        Uin: 12345,
        Itemid: 1001,
        ItemNum: 10,
        AvailPeriod: 999999999,
        Status: 1,
        ObtainTime: '2025-09-26T08:00:00.000Z',
        OtherAttribute: '{"level": 1}',
        ItemType: 1,
        WareHouse: 0,
        CurrentEquipColorationPlanId: 123,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'admin',
        updatedBy: 'admin'
      }]

      mockDb.$queryRawUnsafe.mockResolvedValue(mockDbResult)

      const result = await getCurrentInventoryState(12345, 1001)

      expect(mockDb.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('Uin as uin'),
        12345,
        1001
      )

      expect(result).toEqual(mockDbResult[0])
    })

    it('should return null for non-existent items', async () => {
      mockDb.$queryRawUnsafe.mockResolvedValue([])

      const result = await getCurrentInventoryState(99999, 99999)

      expect(result).toBeNull()
    })
  })

  describe('Error Handling Integration', () => {
    it('should propagate database errors from audit operations', async () => {
      const dbError = new Error('Database connection failed')
      mockDb.auditLog.findUnique.mockRejectedValue(dbError)

      const mockOperation = jest.fn()
      const auditOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'CREATE',
        operatorId: 'test-admin',
        operatorRole: 'admin',
        reason: '测试错误处理'
      }

      await expect(auditInventoryWrite(mockOperation, auditOptions))
        .rejects.toThrow('Database connection failed')
    })

    it('should handle audit log creation failures', async () => {
      const mockOperation = jest.fn().mockResolvedValue({ success: true })
      const auditError = new Error('Audit log creation failed')

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockRejectedValue(auditError)

      const auditOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'CREATE',
        operatorId: 'test-admin',
        operatorRole: 'admin',
        reason: '测试审计错误'
      }

      await expect(auditInventoryWrite(mockOperation, auditOptions))
        .rejects.toThrow('Audit log creation failed')
    })
  })

  describe('Business Logic Edge Cases', () => {
    it('should handle extreme delta values correctly', async () => {
      // Test with maximum safe integer
      const largePositiveDelta = Number.MAX_SAFE_INTEGER - 100
      expect(validateItemNumDelta(100, largePositiveDelta)).toBe(true)

      // Test with very negative delta
      const largeNegativeDelta = -Number.MAX_SAFE_INTEGER
      expect(validateItemNumDelta(100, largeNegativeDelta)).toBe(false)

      // Test boundary conditions
      expect(validateItemNumDelta(1, -1)).toBe(true) // Results in 0, which is valid
      expect(validateItemNumDelta(0, -1)).toBe(false) // Results in -1, invalid
      expect(validateItemNumDelta(0, 0)).toBe(true) // No change
    })

    it('should validate complete workflow with all optional fields', async () => {
      const completeItemData = {
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        itemType: 1,
        warehouse: 0,
        currentEquipColorationPlanId: 123,
        otherAttribute: '{"level": 5, "quality": "epic"}',
        reason: '完整数据测试'
      }

      const validationResult = CreateInventoryItemSchema.safeParse(completeItemData)
      expect(validationResult.success).toBe(true)

      if (!validationResult.success) return

      expect(validationResult.data).toMatchObject({
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        itemType: 1,
        warehouse: 0,
        currentEquipColorationPlanId: 123,
        otherAttribute: '{"level": 5, "quality": "epic"}',
        reason: '完整数据测试'
      })
    })
  })
})
import {
  auditInventoryWrite,
  getCurrentInventoryState,
  InventoryAuditOptions
} from '../audit-inventory'
import { v4 as uuidv4 } from 'uuid'

// Mock database
jest.mock('../db', () => ({
  db: {
    auditLog: {
      findUnique: jest.fn(),
      create: jest.fn()
    },
    $queryRawUnsafe: jest.fn()
  }
}))

import { db } from '../db'
const mockDb = db as jest.Mocked<typeof db>

// Mock UUID
jest.mock('uuid', () => ({
  v4: jest.fn()
}))

const mockedUuidv4 = jest.mocked(uuidv4)

describe('Audit Inventory - Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUuidv4.mockReturnValue('test-audit-id-12345')
  })

  describe('auditInventoryWrite', () => {
    const basicOptions: InventoryAuditOptions = {
      entityUin: 12345,
      entityItemId: 1001,
      operation: 'CREATE',
      operatorId: 'admin123',
      operatorRole: 'admin',
      reason: '测试创建道具'
    }

    it('should execute operation and create audit log for CREATE', async () => {
      const operationResult = { id: 1, itemNum: 10 }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      const result = await auditInventoryWrite(mockOperation, basicOptions)

      expect(mockDb.auditLog.findUnique).toHaveBeenCalledWith({
        where: { idempotencyKey: expect.stringContaining('CREATE_12345_1001') }
      })
      expect(mockOperation).toHaveBeenCalledTimes(1)
      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: {
          auditId: 'test-audit-id-12345',
          entityType: 'inventory_item',
          entityUin: 12345,
          entityItemId: 1001,
          operation: 'CREATE',
          beforeState: '{}',
          afterState: JSON.stringify(operationResult),
          rollbackSql: 'DELETE FROM item WHERE Uin = 12345 AND Itemid = 1001;',
          operatorId: 'admin123',
          operatorRole: 'admin',
          reason: '测试创建道具',
          idempotencyKey: expect.stringContaining('CREATE_12345_1001'),
          ipAddress: undefined,
          userAgent: undefined
        }
      })
      expect(result).toEqual({
        ...operationResult,
        auditId: 'test-audit-id-12345'
      })
    })

    it('should generate correct rollback SQL for UPDATE operation', async () => {
      const operationResult = { itemNum: 20 }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)
      const beforeState = {
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        warehouse: 0
      }

      const updateOptions: InventoryAuditOptions = {
        ...basicOptions,
        operation: 'UPDATE',
        beforeState,
        afterState: operationResult
      }

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      await auditInventoryWrite(mockOperation, updateOptions)

      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          operation: 'UPDATE',
          beforeState: JSON.stringify(beforeState),
          afterState: JSON.stringify(operationResult),
          rollbackSql: 'UPDATE item SET ItemNum = 10, AvailPeriod = 999999999, Status = 1, WareHouse = 0 WHERE Uin = 12345 AND Itemid = 1001;'
        })
      })
    })

    it('should generate correct rollback SQL for DELETE operation', async () => {
      const operationResult = { deleted: true }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)
      const beforeState = {
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        obtainTime: new Date('2025-09-26T08:00:00Z'),
        otherAttribute: '{"level": 1}',
        itemType: 1,
        warehouse: 0,
        currentEquipColorationPlanId: null
      }

      const deleteOptions: InventoryAuditOptions = {
        ...basicOptions,
        operation: 'DELETE',
        beforeState
      }

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      await auditInventoryWrite(mockOperation, deleteOptions)

      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          operation: 'DELETE',
          beforeState: JSON.stringify(beforeState),
          rollbackSql: expect.stringContaining('INSERT INTO item (Uin, Itemid, ItemNum, AvailPeriod, Status, ObtainTime, OtherAttribute, ItemType, WareHouse, CurrentEquipColorationPlanId) VALUES')
        })
      })
    })

    it('should throw error for duplicate idempotency key', async () => {
      const mockOperation = jest.fn()
      const existingAudit = { auditId: 'existing-audit-id' }

      mockDb.auditLog.findUnique.mockResolvedValue(existingAudit)

      await expect(auditInventoryWrite(mockOperation, basicOptions)).rejects.toThrow('操作已存在，幂等键重复')
      expect(mockOperation).not.toHaveBeenCalled()
      expect(mockDb.auditLog.create).not.toHaveBeenCalled()
    })

    it('should use custom idempotency key when provided', async () => {
      const operationResult = { id: 1 }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)
      const customIdempotencyKey = 'custom-key-12345'

      const optionsWithCustomKey: InventoryAuditOptions = {
        ...basicOptions,
        idempotencyKey: customIdempotencyKey
      }

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      await auditInventoryWrite(mockOperation, optionsWithCustomKey)

      expect(mockDb.auditLog.findUnique).toHaveBeenCalledWith({
        where: { idempotencyKey: customIdempotencyKey }
      })
      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          idempotencyKey: customIdempotencyKey
        })
      })
    })

    it('should include IP address and user agent when provided', async () => {
      const operationResult = { id: 1 }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)

      const optionsWithNetwork: InventoryAuditOptions = {
        ...basicOptions,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 Test Browser'
      }

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      await auditInventoryWrite(mockOperation, optionsWithNetwork)

      expect(mockDb.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          ipAddress: '192.168.1.100',
          userAgent: 'Mozilla/5.0 Test Browser'
        })
      })
    })

    it('should handle operation failure and propagate error', async () => {
      const operationError = new Error('Database connection failed')
      const mockOperation = jest.fn().mockRejectedValue(operationError)

      mockDb.auditLog.findUnique.mockResolvedValue(null)

      await expect(auditInventoryWrite(mockOperation, basicOptions)).rejects.toThrow('Database connection failed')
      expect(mockDb.auditLog.create).not.toHaveBeenCalled()
    })

    it('should handle audit log creation failure', async () => {
      const operationResult = { id: 1 }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)
      const auditError = new Error('Audit log creation failed')

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockRejectedValue(auditError)

      await expect(auditInventoryWrite(mockOperation, basicOptions)).rejects.toThrow('Audit log creation failed')
    })
  })

  describe('getCurrentInventoryState', () => {
    it('should return item state when item exists', async () => {
      const mockItemData = [{
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        obtainTime: new Date('2025-09-26T08:00:00Z'),
        otherAttribute: '{"level": 1}',
        itemType: 1,
        warehouse: 0,
        currentEquipColorationPlanId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'admin123',
        updatedBy: 'admin123'
      }]

      mockDb.$queryRawUnsafe.mockResolvedValue(mockItemData)

      const result = await getCurrentInventoryState(12345, 1001)

      expect(mockDb.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        12345,
        1001
      )
      expect(result).toEqual(mockItemData[0])
    })

    it('should return null when item does not exist', async () => {
      mockDb.$queryRawUnsafe.mockResolvedValue([])

      const result = await getCurrentInventoryState(12345, 9999)

      expect(result).toBeNull()
    })

    it('should use correct SQL query with field mapping', async () => {
      mockDb.$queryRawUnsafe.mockResolvedValue([])

      await getCurrentInventoryState(12345, 1001)

      expect(mockDb.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('Uin as uin'),
        expect.anything(),
        expect.anything()
      )
      expect(mockDb.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('Itemid as itemId'),
        expect.anything(),
        expect.anything()
      )
      expect(mockDb.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('ItemNum as itemNum'),
        expect.anything(),
        expect.anything()
      )
      expect(mockDb.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining('WHERE Uin = ? AND Itemid = ?'),
        12345,
        1001
      )
    })

    it('should handle database errors', async () => {
      const dbError = new Error('Database query failed')
      mockDb.$queryRawUnsafe.mockRejectedValue(dbError)

      await expect(getCurrentInventoryState(12345, 1001)).rejects.toThrow('Database query failed')
    })
  })

  describe('SQL Value Formatting', () => {
    it('should format different value types correctly in rollback SQL', async () => {
      const operationResult = { itemNum: 15 }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)
      const beforeState = {
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        obtainTime: new Date('2025-09-26T08:00:00Z'),
        otherAttribute: '{"level": 1}',
        warehouse: null
      }

      const updateOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'UPDATE',
        beforeState,
        operatorId: 'admin123',
        operatorRole: 'admin'
      }

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      await auditInventoryWrite(mockOperation, updateOptions)

      const createCall = mockDb.auditLog.create.mock.calls[0][0]
      const rollbackSql = createCall.data.rollbackSql

      expect(rollbackSql).toContain('ItemNum = 10') // number
      expect(rollbackSql).toContain('AvailPeriod = 999999999') // number
      expect(rollbackSql).toContain('Status = 1') // number
      expect(rollbackSql).toContain("OtherAttribute = '{\"level\": 1}'") // string with quotes
      expect(rollbackSql).toContain('WareHouse = NULL') // null value
    })
  })

  describe('Field Mapping', () => {
    it('should map camelCase fields to PascalCase database columns', async () => {
      const operationResult = { updated: true }
      const mockOperation = jest.fn().mockResolvedValue(operationResult)
      const beforeState = {
        itemNum: 10,
        availPeriod: 999999999,
        warehouse: 0,
        currentEquipColorationPlanId: 123
      }

      const updateOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'UPDATE',
        beforeState,
        operatorId: 'admin123',
        operatorRole: 'admin'
      }

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      await auditInventoryWrite(mockOperation, updateOptions)

      const createCall = mockDb.auditLog.create.mock.calls[0][0]
      const rollbackSql = createCall.data.rollbackSql

      expect(rollbackSql).toContain('ItemNum') // itemNum -> ItemNum
      expect(rollbackSql).toContain('AvailPeriod') // availPeriod -> AvailPeriod
      expect(rollbackSql).toContain('WareHouse') // warehouse -> WareHouse
      expect(rollbackSql).toContain('CurrentEquipColorationPlanId') // currentEquipColorationPlanId -> CurrentEquipColorationPlanId
    })
  })

  describe('Idempotency Key Generation', () => {
    it('should generate unique idempotency key with timestamp', async () => {
      const mockOperation = jest.fn().mockResolvedValue({ id: 1 })
      const originalDateNow = Date.now
      const mockTimestamp = 1695715200000

      const timestampOptions: InventoryAuditOptions = {
        entityUin: 12345,
        entityItemId: 1001,
        operation: 'CREATE',
        operatorId: 'admin123',
        operatorRole: 'admin',
        reason: '测试创建道具'
      }

      Date.now = jest.fn(() => mockTimestamp)

      mockDb.auditLog.findUnique.mockResolvedValue(null)
      mockDb.auditLog.create.mockResolvedValue({ auditId: 'test-audit-id-12345' })

      await auditInventoryWrite(mockOperation, timestampOptions)

      expect(mockDb.auditLog.findUnique).toHaveBeenCalledWith({
        where: { idempotencyKey: `CREATE_12345_1001_${mockTimestamp}` }
      })

      Date.now = originalDateNow
    })
  })
})
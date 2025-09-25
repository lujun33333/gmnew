import {
  CreateInventoryItemSchema,
  UpdateInventoryItemSchema,
  DeleteInventoryItemSchema,
  InventoryQuerySchema,
  validateItemNumDelta,
  formatValidationErrors
} from '../inventory'

describe('Inventory Validators - Unit Tests', () => {
  describe('CreateInventoryItemSchema', () => {
    it('should validate valid item creation data', () => {
      const validData = {
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        availPeriod: 999999999,
        status: 1,
        itemType: 1,
        warehouse: 0,
        otherAttribute: JSON.stringify({ level: 1 }),
        reason: '添加新道具'
      }

      const result = CreateInventoryItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.uin).toBe(12345)
        expect(result.data.itemId).toBe(1001)
        expect(result.data.itemNum).toBe(10)
      }
    })

    it('should apply default values for optional fields', () => {
      const minimalData = {
        uin: 12345,
        itemId: 1001
      }

      const result = CreateInventoryItemSchema.safeParse(minimalData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.itemNum).toBe(1) // default
        expect(result.data.availPeriod).toBe(-1) // default
        expect(result.data.status).toBe(0) // default
        expect(result.data.warehouse).toBe(0) // default
        expect(result.data.otherAttribute).toBe('') // default
      }
    })

    it('should reject negative itemNum', () => {
      const invalidData = {
        uin: 12345,
        itemId: 1001,
        itemNum: -5
      }

      const result = CreateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.path.includes('itemNum') && err.message.includes('不能为负数')
        )).toBe(true)
      }
    })

    it('should reject invalid UIN', () => {
      const invalidData = {
        uin: -1,
        itemId: 1001
      }

      const result = CreateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.path.includes('uin') && err.message.includes('正整数')
        )).toBe(true)
      }
    })

    it('should reject invalid itemId', () => {
      const invalidData = {
        uin: 12345,
        itemId: 0
      }

      const result = CreateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.path.includes('itemId') && err.message.includes('正整数')
        )).toBe(true)
      }
    })

    it('should validate availPeriod allows -1 for permanent', () => {
      const validData = {
        uin: 12345,
        itemId: 1001,
        availPeriod: -1
      }

      const result = CreateInventoryItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.availPeriod).toBe(-1)
      }
    })

    it('should reject availPeriod less than -1', () => {
      const invalidData = {
        uin: 12345,
        itemId: 1001,
        availPeriod: -2
      }

      const result = CreateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })
  })

  describe('UpdateInventoryItemSchema', () => {
    it('should validate delta operation', () => {
      const validData = {
        itemNumDelta: 5,
        reason: 'GM 奖励道具'
      }

      const result = UpdateInventoryItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.itemNumDelta).toBe(5)
        expect(result.data.reason).toBe('GM 奖励道具')
      }
    })

    it('should validate direct itemNum update', () => {
      const validData = {
        itemNum: 100
      }

      const result = UpdateInventoryItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.itemNum).toBe(100)
      }
    })

    it('should reject both itemNum and itemNumDelta', () => {
      const invalidData = {
        itemNum: 100,
        itemNumDelta: 5
      }

      const result = UpdateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.message.includes('不能同时指定')
        )).toBe(true)
      }
    })

    it('should require at least one field to update', () => {
      const invalidData = {}

      const result = UpdateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.message.includes('至少需要更新一个字段')
        )).toBe(true)
      }
    })

    it('should validate other field updates', () => {
      const validData = {
        availPeriod: 999999999,
        status: 2,
        warehouse: 1,
        otherAttribute: '{"upgraded": true}'
      }

      const result = UpdateInventoryItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.availPeriod).toBe(999999999)
        expect(result.data.status).toBe(2)
        expect(result.data.warehouse).toBe(1)
      }
    })

    it('should allow negative itemNumDelta', () => {
      const validData = {
        itemNumDelta: -10
      }

      const result = UpdateInventoryItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.itemNumDelta).toBe(-10)
      }
    })
  })

  describe('DeleteInventoryItemSchema', () => {
    it('should validate delete operation with reason', () => {
      const validData = {
        reason: '违规道具删除'
      }

      const result = DeleteInventoryItemSchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.reason).toBe('违规道具删除')
      }
    })

    it('should require reason', () => {
      const invalidData = {}

      const result = DeleteInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.path.includes('reason')
        )).toBe(true)
      }
    })

    it('should reject empty reason', () => {
      const invalidData = {
        reason: ''
      }

      const result = DeleteInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })
  })

  describe('InventoryQuerySchema', () => {
    it('should validate basic query with defaults', () => {
      const validData = {}

      const result = InventoryQuerySchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.page).toBe(1)
        expect(result.data.limit).toBe(20)
        expect(result.data.sortBy).toBe('obtainTime')
        expect(result.data.sortOrder).toBe('desc')
      }
    })

    it('should validate query with all parameters', () => {
      const validData = {
        page: '2',
        limit: '50',
        sortBy: 'itemNum',
        sortOrder: 'asc',
        itemType: '1',
        status: '1',
        warehouse: '0',
        itemName: 'test item',
        itemNumMin: '10',
        itemNumMax: '100'
      }

      const result = InventoryQuerySchema.safeParse(validData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.page).toBe(2)
        expect(result.data.limit).toBe(50)
        expect(result.data.sortBy).toBe('itemNum')
        expect(result.data.sortOrder).toBe('asc')
        expect(result.data.itemType).toBe(1)
        expect(result.data.status).toBe(1)
        expect(result.data.warehouse).toBe(0)
        expect(result.data.itemName).toBe('test item')
        expect(result.data.itemNumMin).toBe(10)
        expect(result.data.itemNumMax).toBe(100)
      }
    })

    it('should reject invalid sortBy field', () => {
      const invalidData = {
        sortBy: 'invalidField'
      }

      const result = InventoryQuerySchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })

    it('should reject invalid sortOrder', () => {
      const invalidData = {
        sortOrder: 'invalid'
      }

      const result = InventoryQuerySchema.safeParse(invalidData)
      expect(result.success).toBe(false)
    })

    it('should enforce limit maximum', () => {
      const invalidData = {
        limit: '101'
      }

      const result = InventoryQuerySchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.message.includes('最多100条')
        )).toBe(true)
      }
    })

    it('should validate time range', () => {
      const invalidData = {
        obtainTimeFrom: 2000000000,
        obtainTimeTo: 1000000000
      }

      const result = InventoryQuerySchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.message.includes('开始时间不能晚于结束时间')
        )).toBe(true)
      }
    })

    it('should validate quantity range', () => {
      const invalidData = {
        itemNumMin: 100,
        itemNumMax: 50
      }

      const result = InventoryQuerySchema.safeParse(invalidData)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.errors.some(err =>
          err.message.includes('最小数量不能大于最大数量')
        )).toBe(true)
      }
    })
  })

  describe('validateItemNumDelta', () => {
    it('should return true for positive delta on any quantity', () => {
      expect(validateItemNumDelta(10, 5)).toBe(true)
      expect(validateItemNumDelta(0, 1)).toBe(true)
      expect(validateItemNumDelta(100, 50)).toBe(true)
    })

    it('should return true for negative delta that results in non-negative quantity', () => {
      expect(validateItemNumDelta(10, -5)).toBe(true)
      expect(validateItemNumDelta(100, -50)).toBe(true)
      expect(validateItemNumDelta(1, -1)).toBe(true) // 1 + (-1) = 0, which is valid
    })

    it('should return false for negative delta that would create negative result', () => {
      expect(validateItemNumDelta(5, -10)).toBe(false)
      expect(validateItemNumDelta(0, -1)).toBe(false)
      expect(validateItemNumDelta(50, -100)).toBe(false)
    })

    it('should return true for delta that equals current quantity (result = 0)', () => {
      expect(validateItemNumDelta(10, -10)).toBe(true) // 10 + (-10) = 0, which is valid
      expect(validateItemNumDelta(5, -5)).toBe(true) // 5 + (-5) = 0, which is valid
    })

    it('should handle edge cases correctly', () => {
      expect(validateItemNumDelta(10, 0)).toBe(true) // no change
      expect(validateItemNumDelta(2, -1)).toBe(true) // 2 + (-1) = 1 > 0
      expect(validateItemNumDelta(1, 0)).toBe(true) // no change
    })
  })

  describe('formatValidationErrors', () => {
    it('should format Zod errors correctly', () => {
      const invalidData = {
        uin: -1,
        itemId: 0,
        itemNum: -5
      }

      const result = CreateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)

      if (!result.success) {
        const formatted = formatValidationErrors(result.error)
        expect(Array.isArray(formatted)).toBe(true)
        expect(formatted.length).toBeGreaterThan(0)

        formatted.forEach(error => {
          expect(error).toHaveProperty('field')
          expect(error).toHaveProperty('message')
          expect(typeof error.field).toBe('string')
          expect(typeof error.message).toBe('string')
        })
      }
    })

    it('should handle nested path errors', () => {
      const invalidData = {
        itemNum: 100,
        itemNumDelta: 5  // violates refinement
      }

      const result = UpdateInventoryItemSchema.safeParse(invalidData)
      expect(result.success).toBe(false)

      if (!result.success) {
        const formatted = formatValidationErrors(result.error)
        const deltaError = formatted.find(err => err.field === 'itemNumDelta')
        expect(deltaError).toBeDefined()
        expect(deltaError?.message).toContain('不能同时指定')
      }
    })
  })

  describe('Schema Integration Tests', () => {
    it('should handle complete create-update-delete workflow', () => {
      // Create
      const createData = {
        uin: 12345,
        itemId: 1001,
        itemNum: 100,
        availPeriod: 999999999,
        status: 1,
        itemType: 1,
        warehouse: 0
      }
      const createResult = CreateInventoryItemSchema.safeParse(createData)
      expect(createResult.success).toBe(true)

      // Update with delta
      const updateData = {
        itemNumDelta: -20,
        reason: 'GM 调整'
      }
      const updateResult = UpdateInventoryItemSchema.safeParse(updateData)
      expect(updateResult.success).toBe(true)

      // Delete
      const deleteData = {
        reason: '违规道具删除'
      }
      const deleteResult = DeleteInventoryItemSchema.safeParse(deleteData)
      expect(deleteResult.success).toBe(true)
    })

    it('should validate complex query with all filters', () => {
      const queryData = {
        page: 2,
        limit: 50,
        sortBy: 'itemNum',
        sortOrder: 'asc',
        itemType: 1,
        status: 1,
        warehouse: 0,
        itemName: 'test',
        itemNumMin: 10,
        itemNumMax: 100,
        obtainTimeFrom: 1000000000,
        obtainTimeTo: 2000000000
      }

      const result = InventoryQuerySchema.safeParse(queryData)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.page).toBe(2)
        expect(result.data.limit).toBe(50)
        expect(result.data.sortBy).toBe('itemNum')
        expect(result.data.sortOrder).toBe('asc')
        expect(result.data.itemType).toBe(1)
        expect(result.data.status).toBe(1)
        expect(result.data.warehouse).toBe(0)
        expect(result.data.itemName).toBe('test')
        expect(result.data.itemNumMin).toBe(10)
        expect(result.data.itemNumMax).toBe(100)
        expect(result.data.obtainTimeFrom).toBe(1000000000)
        expect(result.data.obtainTimeTo).toBe(2000000000)
      }
    })
  })
})
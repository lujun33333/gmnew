import {
  CreateInventoryItemSchema,
  UpdateInventoryItemSchema,
  DeleteInventoryItemSchema,
  InventoryQuerySchema,
  UinParamSchema,
  ItemIdParamSchema,
  BatchUpdateSchema,
  validateItemNumDelta,
  formatValidationErrors
} from '../validators/inventory';
import { z } from 'zod';

describe('Inventory Validators', () => {
  describe('CreateInventoryItemSchema', () => {
    it('should validate valid create data', () => {
      const validData = {
        uin: 12345,
        itemId: 1001,
        itemNum: 10,
        availPeriod: 1640995200,
        status: 1,
        itemType: 2,
        warehouse: 1,
        otherAttribute: '{"color": "red"}'
      };

      const result = CreateInventoryItemSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.uin).toBe(12345);
        expect(result.data.itemId).toBe(1001);
      }
    });

    it('should apply defaults for optional fields', () => {
      const minimalData = {
        uin: 12345,
        itemId: 1001
      };

      const result = CreateInventoryItemSchema.safeParse(minimalData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.itemNum).toBe(1);
        expect(result.data.availPeriod).toBe(-1);
        expect(result.data.status).toBe(0);
        expect(result.data.otherAttribute).toBe('');
      }
    });

    it('should reject negative UIN', () => {
      const invalidData = {
        uin: -123,
        itemId: 1001
      };

      const result = CreateInventoryItemSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject negative itemNum', () => {
      const invalidData = {
        uin: 12345,
        itemId: 1001,
        itemNum: -5
      };

      const result = CreateInventoryItemSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('UpdateInventoryItemSchema', () => {
    it('should validate delta update', () => {
      const validData = {
        itemNumDelta: 5,
        status: 2,
        reason: 'Adding items from quest reward'
      };

      const result = UpdateInventoryItemSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.itemNumDelta).toBe(5);
      }
    });

    it('should validate direct itemNum update', () => {
      const validData = {
        itemNum: 100,
        reason: 'Setting exact quantity'
      };

      const result = UpdateInventoryItemSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject both itemNum and itemNumDelta', () => {
      const invalidData = {
        itemNum: 10,
        itemNumDelta: 5
      };

      const result = UpdateInventoryItemSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('不能同时指定 itemNum 和 itemNumDelta');
      }
    });

    it('should reject empty update (no fields specified)', () => {
      const invalidData = {};

      const result = UpdateInventoryItemSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('至少需要更新一个字段');
      }
    });

    it('should accept negative delta for item removal', () => {
      const validData = {
        itemNumDelta: -3,
        reason: 'Items used in crafting'
      };

      const result = UpdateInventoryItemSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe('DeleteInventoryItemSchema', () => {
    it('should validate with required reason', () => {
      const validData = {
        reason: 'Item expired and needs removal'
      };

      const result = DeleteInventoryItemSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject empty reason', () => {
      const invalidData = {
        reason: ''
      };

      const result = DeleteInventoryItemSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject missing reason', () => {
      const invalidData = {};

      const result = DeleteInventoryItemSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('InventoryQuerySchema', () => {
    it('should validate with default values', () => {
      const emptyQuery = {};

      const result = InventoryQuerySchema.safeParse(emptyQuery);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(20);
        expect(result.data.sortBy).toBe('obtainTime');
        expect(result.data.sortOrder).toBe('desc');
      }
    });

    it('should validate with string numbers (URL params)', () => {
      const queryData = {
        page: '2',
        limit: '50',
        itemType: '1',
        status: '1'
      };

      const result = InventoryQuerySchema.safeParse(queryData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.limit).toBe(50);
        expect(result.data.itemType).toBe(1);
      }
    });

    it('should reject invalid date range', () => {
      const invalidData = {
        obtainTimeFrom: 1640995200,
        obtainTimeTo: 1640908800  // Earlier than 'from'
      };

      const result = InventoryQuerySchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('开始时间不能晚于结束时间');
      }
    });

    it('should reject invalid quantity range', () => {
      const invalidData = {
        itemNumMin: 10,
        itemNumMax: 5  // Less than min
      };

      const result = InventoryQuerySchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('最小数量不能大于最大数量');
      }
    });

    it('should reject limit over 100', () => {
      const invalidData = {
        limit: '150'
      };

      const result = InventoryQuerySchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('Parameter Schemas', () => {
    it('should validate UIN parameter', () => {
      const validData = { uin: '12345' };

      const result = UinParamSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.uin).toBe(12345);
      }
    });

    it('should reject non-numeric UIN', () => {
      const invalidData = { uin: 'abc123' };

      const result = UinParamSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should validate ItemId parameter', () => {
      const validData = { itemId: '1001' };

      const result = ItemIdParamSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.itemId).toBe(1001);
      }
    });
  });

  describe('BatchUpdateSchema', () => {
    it('should validate batch update', () => {
      const validData = {
        items: [
          { itemId: 1001, itemNumDelta: 5 },
          { itemId: 1002, itemNumDelta: -2 },
          { itemId: 1003, itemNumDelta: 10 }
        ],
        reason: 'Quest completion rewards'
      };

      const result = BatchUpdateSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject empty items array', () => {
      const invalidData = {
        items: [],
        reason: 'Test operation'
      };

      const result = BatchUpdateSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject duplicate itemIds', () => {
      const invalidData = {
        items: [
          { itemId: 1001, itemNumDelta: 5 },
          { itemId: 1001, itemNumDelta: -2 }  // Duplicate
        ],
        reason: 'Test operation'
      };

      const result = BatchUpdateSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('批量操作中不能包含重复的道具ID');
      }
    });

    it('should reject too many items (over 50)', () => {
      const items = Array.from({ length: 51 }, (_, i) => ({
        itemId: 1000 + i,
        itemNumDelta: 1
      }));

      const invalidData = {
        items,
        reason: 'Mass operation'
      };

      const result = BatchUpdateSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('Helper Functions', () => {
    describe('validateItemNumDelta', () => {
      it('should allow positive delta', () => {
        expect(validateItemNumDelta(10, 5)).toBe(true);
      });

      it('should allow negative delta within bounds', () => {
        expect(validateItemNumDelta(10, -5)).toBe(true);
      });

      it('should reject delta that would create negative quantity', () => {
        expect(validateItemNumDelta(5, -10)).toBe(false);
      });

      it('should allow delta that results in zero', () => {
        expect(validateItemNumDelta(5, -5)).toBe(true);
      });
    });

    describe('formatValidationErrors', () => {
      it('should format Zod errors correctly', () => {
        const invalidData = {
          uin: -123,
          itemId: 'invalid'
        };

        const result = CreateInventoryItemSchema.safeParse(invalidData);
        expect(result.success).toBe(false);

        if (!result.success) {
          const formattedErrors = formatValidationErrors(result.error);
          expect(Array.isArray(formattedErrors)).toBe(true);
          expect(formattedErrors.length).toBeGreaterThan(0);
          expect(formattedErrors[0]).toHaveProperty('field');
          expect(formattedErrors[0]).toHaveProperty('message');
        }
      });
    });
  });
});
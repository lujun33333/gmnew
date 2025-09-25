import { db } from './db';
import { v4 as uuidv4 } from 'uuid';

export interface InventoryAuditOptions {
  entityUin: number;
  entityItemId: number;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  beforeState?: any;
  afterState?: any;
  operatorId: string;
  operatorRole: string;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
  idempotencyKey?: string;
}

export interface InventoryAuditResult {
  auditId: string;
}

export async function auditInventoryWrite<T>(
  operation: () => Promise<T>,
  options: InventoryAuditOptions
): Promise<T & InventoryAuditResult> {
  const auditId = uuidv4();
  const idempotencyKey = options.idempotencyKey || `${options.operation}_${options.entityUin}_${options.entityItemId}_${Date.now()}`;

  try {
    // Check for duplicate idempotency key
    const existingAudit = await db.auditLog.findUnique({
      where: { idempotencyKey }
    });

    if (existingAudit) {
      throw new Error(`操作已存在，幂等键重复: ${idempotencyKey}`);
    }

    // Execute the operation
    const result = await operation();

    // Generate rollback SQL based on operation type
    let rollbackSql = '';
    if (options.operation === 'CREATE') {
      rollbackSql = `DELETE FROM item WHERE Uin = ${options.entityUin} AND Itemid = ${options.entityItemId};`;
    } else if (options.operation === 'UPDATE' && options.beforeState) {
      const before = options.beforeState;
      const setParts = Object.entries(before)
        .filter(([key]) => key !== 'uin' && key !== 'itemId') // Skip read-only fields
        .map(([key, value]) => {
          const dbColumn = mapFieldToColumn(key);
          return `${dbColumn} = ${formatSqlValue(value)}`;
        });
      rollbackSql = `UPDATE item SET ${setParts.join(', ')} WHERE Uin = ${options.entityUin} AND Itemid = ${options.entityItemId};`;
    } else if (options.operation === 'DELETE' && options.beforeState) {
      const before = options.beforeState;
      const columns = Object.keys(before).map(mapFieldToColumn);
      const values = Object.values(before).map(formatSqlValue);
      rollbackSql = `INSERT INTO item (${columns.join(', ')}) VALUES (${values.join(', ')});`;
    }

    // Create audit log entry
    await db.auditLog.create({
      data: {
        auditId,
        entityType: 'inventory_item',
        entityUin: options.entityUin,
        entityItemId: options.entityItemId,
        operation: options.operation,
        beforeState: options.beforeState ? JSON.stringify(options.beforeState) : '{}',
        afterState: options.afterState ? JSON.stringify(options.afterState) : JSON.stringify(result),
        rollbackSql,
        operatorId: options.operatorId,
        operatorRole: options.operatorRole,
        reason: options.reason || '',
        idempotencyKey,
        ipAddress: options.ipAddress,
        userAgent: options.userAgent
      }
    });

    return {
      ...result,
      auditId
    } as T & InventoryAuditResult;

  } catch (error) {
    console.error('Inventory audit error:', error);
    throw error;
  }
}

// Helper function to map camelCase field names to database column names
function mapFieldToColumn(field: string): string {
  const mapping: Record<string, string> = {
    uin: 'Uin',
    itemId: 'Itemid',
    itemNum: 'ItemNum',
    availPeriod: 'AvailPeriod',
    status: 'Status',
    obtainTime: 'ObtainTime',
    otherAttribute: 'OtherAttribute',
    itemType: 'ItemType',
    warehouse: 'WareHouse',
    currentEquipColorationPlanId: 'CurrentEquipColorationPlanId'
  };
  return mapping[field] || field;
}

// Helper function to format values for SQL
function formatSqlValue(value: any): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'string') {
    return `'${value.replace(/'/g, "''")}'`; // Escape single quotes
  }
  if (typeof value === 'number') {
    return value.toString();
  }
  if (typeof value === 'boolean') {
    return value ? '1' : '0';
  }
  if (value instanceof Date) {
    return `'${value.toISOString()}'`;
  }
  return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
}

// Helper function to get current item state from database
export async function getCurrentInventoryState(uin: number, itemId: number): Promise<any | null> {
  const result = await db.$queryRawUnsafe(`
    SELECT
      Uin as uin,
      Itemid as itemId,
      ItemNum as itemNum,
      AvailPeriod as availPeriod,
      Status as status,
      ObtainTime as obtainTime,
      OtherAttribute as otherAttribute,
      ItemType as itemType,
      WareHouse as warehouse,
      CurrentEquipColorationPlanId as currentEquipColorationPlanId,
      createdAt,
      updatedAt,
      createdBy,
      updatedBy
    FROM item
    WHERE Uin = ? AND Itemid = ?
    LIMIT 1
  `, uin, itemId);

  const items = result as any[];
  return items.length > 0 ? items[0] : null;
}
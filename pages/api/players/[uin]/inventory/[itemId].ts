import { NextApiRequest, NextApiResponse } from 'next';
import { db } from '../../../../../src/lib/db';
import {
  UinParamSchema,
  ItemIdParamSchema,
  UpdateInventoryItemSchema,
  DeleteInventoryItemSchema,
  formatValidationErrors,
  validateItemNumDelta
} from '../../../../../src/lib/validators/inventory';
import { auditInventoryWrite, getCurrentInventoryState } from '../../../../../src/lib/audit-inventory';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Extract UIN and itemId from route parameters
  const { uin, itemId } = req.query;

  // Validate UIN parameter
  const uinResult = UinParamSchema.safeParse({ uin });
  if (!uinResult.success) {
    return res.status(400).json({
      error: 'UIN 参数无效',
      code: 'INVALID_UIN_PARAM',
      details: formatValidationErrors(uinResult.error)
    });
  }

  // Validate itemId parameter
  const itemIdResult = ItemIdParamSchema.safeParse({ itemId });
  if (!itemIdResult.success) {
    return res.status(400).json({
      error: '道具ID 参数无效',
      code: 'INVALID_ITEM_ID_PARAM',
      details: formatValidationErrors(itemIdResult.error)
    });
  }

  const { uin: validatedUin } = uinResult.data;
  const { itemId: validatedItemId } = itemIdResult.data;

  if (req.method === 'GET') {
    return handleGetInventoryItem(req, res, validatedUin, validatedItemId);
  } else if (req.method === 'PATCH') {
    return handleUpdateInventoryItem(req, res, validatedUin, validatedItemId);
  } else if (req.method === 'DELETE') {
    return handleDeleteInventoryItem(req, res, validatedUin, validatedItemId);
  } else {
    return res.status(405).json({
      error: '方法不被允许',
      code: 'METHOD_NOT_ALLOWED'
    });
  }
}

async function handleGetInventoryItem(req: NextApiRequest, res: NextApiResponse, validatedUin: number, validatedItemId: number) {
  try {
    // Query for the specific inventory item with ItemName join
    const itemQuery = `
      SELECT
        i.Uin as uin,
        i.Itemid as itemId,
        i.ItemNum as itemNum,
        i.AvailPeriod as availPeriod,
        i.Status as status,
        i.ObtainTime as obtainTime,
        i.OtherAttribute as otherAttribute,
        i.ItemType as itemType,
        i.WareHouse as warehouse,
        i.CurrentEquipColorationPlanId as currentEquipColorationPlanId,
        i.createdAt,
        i.updatedAt,
        i.createdBy,
        i.updatedBy,
        def.Name as itemName,
        def.Type as itemTypeDescription,
        def.Mess as itemDescription,
        def.BuyFlag as buyFlag,
        def.GameType as gameType,
        def.lockid as lockId
      FROM item i
      LEFT JOIN itemallnew def ON i.Itemid = def.ID
      WHERE i.Uin = ? AND i.Itemid = ?
      LIMIT 1
    `;

    const result = await db.$queryRawUnsafe(itemQuery, validatedUin, validatedItemId);
    const items = result as any[];

    if (!items || items.length === 0) {
      return res.status(404).json({
        error: '背包道具未找到',
        code: 'INVENTORY_ITEM_NOT_FOUND',
        message: `玩家 ${validatedUin} 的背包中没有道具 ${validatedItemId}`
      });
    }

    const item = items[0];

    // Parse otherAttribute as JSON if it's a valid JSON string
    let parsedOtherAttribute: any = {};
    if (item.otherAttribute && item.otherAttribute !== '') {
      try {
        if (typeof item.otherAttribute === 'string' &&
            (item.otherAttribute.startsWith('{') || item.otherAttribute.startsWith('['))) {
          parsedOtherAttribute = JSON.parse(item.otherAttribute);
        } else if (typeof item.otherAttribute === 'number') {
          parsedOtherAttribute = { value: item.otherAttribute };
        } else {
          parsedOtherAttribute = { raw: item.otherAttribute };
        }
      } catch (e) {
        parsedOtherAttribute = { raw: item.otherAttribute };
      }
    }

    // Format the response with complete item details
    const formattedItem = {
      // Basic inventory info (read-only fields marked)
      uin: item.uin, // READ-ONLY
      itemId: item.itemId, // READ-ONLY
      obtainTime: item.obtainTime, // READ-ONLY

      // Mutable inventory fields
      itemNum: item.itemNum,
      availPeriod: item.availPeriod,
      status: item.status,
      warehouse: item.warehouse,
      currentEquipColorationPlanId: item.currentEquipColorationPlanId,
      otherAttribute: parsedOtherAttribute,
      itemType: item.itemType,

      // Audit fields
      createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
      updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : null,
      createdBy: item.createdBy,
      updatedBy: item.updatedBy,

      // Item definition data (from itemallnew - for display only)
      itemDefinition: {
        itemName: item.itemName || `道具 ${item.itemId}`,
        itemTypeDescription: item.itemTypeDescription,
        itemDescription: item.itemDescription,
        buyFlag: item.buyFlag,
        gameType: item.gameType,
        lockId: item.lockId
      },

      // Computed fields
      isExpired: item.availPeriod > 0 && item.availPeriod < Math.floor(Date.now() / 1000),
      formattedObtainTime: new Date(item.obtainTime * 1000).toISOString(),
      formattedAvailPeriod: item.availPeriod === -1 ? 'Permanent' :
                           item.availPeriod === 0 ? 'Not Set' :
                           new Date(item.availPeriod * 1000).toISOString()
    };

    // Get recent audit logs for this item (optional - for change history)
    const auditQuery = `
      SELECT
        auditId,
        operation,
        beforeState,
        afterState,
        operatorId,
        operatorRole,
        reason,
        timestamp,
        idempotencyKey
      FROM gm_audit
      WHERE entityUin = ? AND entityItemId = ?
      ORDER BY timestamp DESC
      LIMIT 10
    `;

    const auditLogs = await db.$queryRawUnsafe(auditQuery, validatedUin, validatedItemId);
    const formattedAuditLogs = (auditLogs as any[]).map(log => ({
      auditId: log.auditId,
      operation: log.operation,
      beforeState: log.beforeState ? JSON.parse(log.beforeState) : null,
      afterState: log.afterState ? JSON.parse(log.afterState) : null,
      operatorId: log.operatorId,
      operatorRole: log.operatorRole,
      reason: log.reason,
      timestamp: new Date(log.timestamp).toISOString(),
      idempotencyKey: log.idempotencyKey
    }));

    return res.status(200).json({
      success: true,
      data: {
        item: formattedItem,
        auditHistory: formattedAuditLogs,
        metadata: {
          lastUpdated: formattedItem.updatedAt || formattedItem.createdAt,
          canEdit: true, // TODO: Add RBAC check
          canDelete: false, // TODO: Add admin role check
          constraints: {
            uinReadOnly: true,
            itemIdReadOnly: true,
            obtainTimeReadOnly: true,
            itemNumMinimum: 0
          }
        }
      }
    });

  } catch (error) {
    console.error('Inventory detail API error:', error);

    return res.status(500).json({
      error: '获取道具详情失败',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? (error as Error).message : '服务器内部错误'
    });
  }
}

async function handleUpdateInventoryItem(req: NextApiRequest, res: NextApiResponse, validatedUin: number, validatedItemId: number) {
  try {
    // Parse and validate request body
    const body = req.body;
    const validation = UpdateInventoryItemSchema.safeParse(body);

    if (!validation.success) {
      return res.status(400).json({
        error: '更新数据无效',
        code: 'INVALID_UPDATE_DATA',
        details: formatValidationErrors(validation.error)
      });
    }

    const updateData = validation.data;

    // Get current item state
    const currentItem = await getCurrentInventoryState(validatedUin, validatedItemId);
    if (!currentItem) {
      return res.status(404).json({
        error: '背包道具未找到',
        code: 'INVENTORY_ITEM_NOT_FOUND',
        message: `玩家 ${validatedUin} 的背包中没有道具 ${validatedItemId}`
      });
    }

    const operatorId = req.headers['x-operator-id']?.toString() || 'system';
    const operatorRole = req.headers['x-operator-role']?.toString() || 'admin';
    const userAgent = req.headers['user-agent'] || '';
    const ipAddress = req.headers['x-forwarded-for']?.toString() || req.headers['x-real-ip']?.toString() || req.socket?.remoteAddress || '127.0.0.1';

    // Handle delta operations for itemNum
    let finalItemNum = currentItem.itemNum;
    if (updateData.itemNumDelta !== undefined) {
      if (!validateItemNumDelta(currentItem.itemNum, updateData.itemNumDelta)) {
        return res.status(400).json({
          error: '数量变更无效',
          code: 'INVALID_DELTA_OPERATION',
          message: `增量操作 ${updateData.itemNumDelta} 会导致负数量，当前数量: ${currentItem.itemNum}`
        });
      }
      finalItemNum = currentItem.itemNum + updateData.itemNumDelta;
    } else if (updateData.itemNum !== undefined) {
      finalItemNum = updateData.itemNum;
    }

    const result = await auditInventoryWrite(
      async () => {
        // Build dynamic update query
        const updateFields: string[] = [];
        const updateParams: any[] = [];

        if (updateData.itemNum !== undefined || updateData.itemNumDelta !== undefined) {
          updateFields.push('ItemNum = ?');
          updateParams.push(finalItemNum);
        }

        if (updateData.availPeriod !== undefined) {
          updateFields.push('AvailPeriod = ?');
          updateParams.push(updateData.availPeriod);
        }

        if (updateData.status !== undefined) {
          updateFields.push('Status = ?');
          updateParams.push(updateData.status);
        }

        if (updateData.warehouse !== undefined) {
          updateFields.push('WareHouse = ?');
          updateParams.push(updateData.warehouse);
        }

        if (updateData.currentEquipColorationPlanId !== undefined) {
          updateFields.push('CurrentEquipColorationPlanId = ?');
          updateParams.push(updateData.currentEquipColorationPlanId);
        }

        if (updateData.otherAttribute !== undefined) {
          updateFields.push('OtherAttribute = ?');
          updateParams.push(updateData.otherAttribute);
        }

        updateFields.push('updatedAt = NOW()');
        updateFields.push('updatedBy = ?');
        updateParams.push(operatorId);

        // Add WHERE clause parameters
        updateParams.push(validatedUin, validatedItemId);

        // Execute update
        await db.$queryRawUnsafe(`
          UPDATE item
          SET ${updateFields.join(', ')}
          WHERE Uin = ? AND Itemid = ?
        `, ...updateParams);

        // Return updated item with ItemName
        const updatedResult = await db.$queryRawUnsafe(`
          SELECT
            i.Uin as uin,
            i.Itemid as itemId,
            i.ItemNum as itemNum,
            i.AvailPeriod as availPeriod,
            i.Status as status,
            i.ObtainTime as obtainTime,
            i.OtherAttribute as otherAttribute,
            i.ItemType as itemType,
            i.WareHouse as warehouse,
            i.CurrentEquipColorationPlanId as currentEquipColorationPlanId,
            i.createdAt,
            i.updatedAt,
            i.createdBy,
            i.updatedBy,
            def.Name as itemName,
            def.Type as itemTypeDescription,
            def.Mess as itemDescription
          FROM item i
          LEFT JOIN itemallnew def ON i.Itemid = def.ID
          WHERE i.Uin = ? AND i.Itemid = ?
        `, validatedUin, validatedItemId);

        const items = updatedResult as any[];
        return items[0];
      },
      {
        entityUin: validatedUin,
        entityItemId: validatedItemId,
        operation: 'UPDATE',
        beforeState: currentItem,
        operatorId,
        operatorRole,
        reason: updateData.reason || '更新道具信息',
        ipAddress,
        userAgent
      }
    );

    const formattedItem = {
      ...result,
      createdAt: result.createdAt ? new Date(result.createdAt).toISOString() : null,
      updatedAt: result.updatedAt ? new Date(result.updatedAt).toISOString() : null,
      itemName: result.itemName || `道具 ${result.itemId}`
    };

    // Include delta information if it was a delta operation
    const responseData: any = {
      item: formattedItem,
      auditId: result.auditId
    };

    if (updateData.itemNumDelta !== undefined) {
      responseData.delta = {
        previousQuantity: currentItem.itemNum,
        deltaApplied: updateData.itemNumDelta,
        newQuantity: result.itemNum
      };
    }

    return res.status(200).json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('Update inventory item API error:', error);

    return res.status(500).json({
      error: '更新道具失败',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? (error as Error).message : '服务器内部错误'
    });
  }
}

async function handleDeleteInventoryItem(req: NextApiRequest, res: NextApiResponse, validatedUin: number, validatedItemId: number) {
  try {
    // Parse and validate request body
    const body = req.body;
    const validation = DeleteInventoryItemSchema.safeParse(body);

    if (!validation.success) {
      return res.status(400).json({
        error: '删除数据无效',
        code: 'INVALID_DELETE_DATA',
        details: formatValidationErrors(validation.error)
      });
    }

    const deleteData = validation.data;

    // Check operator permissions - DELETE requires admin role
    const operatorRole = req.headers['x-operator-role']?.toString() || 'user';
    if (operatorRole !== 'admin') {
      return res.status(403).json({
        error: '权限不足',
        code: 'INSUFFICIENT_PERMISSIONS',
        message: '删除道具需要管理员权限'
      });
    }

    // Get current item state
    const currentItem = await getCurrentInventoryState(validatedUin, validatedItemId);
    if (!currentItem) {
      return res.status(404).json({
        error: '背包道具未找到',
        code: 'INVENTORY_ITEM_NOT_FOUND',
        message: `玩家 ${validatedUin} 的背包中没有道具 ${validatedItemId}`
      });
    }

    const operatorId = req.headers['x-operator-id']?.toString() || 'system';
    const userAgent = req.headers['user-agent'] || '';
    const ipAddress = req.headers['x-forwarded-for']?.toString() || req.headers['x-real-ip']?.toString() || req.socket?.remoteAddress || '127.0.0.1';

    const result = await auditInventoryWrite(
      async () => {
        // Delete the item
        await db.$queryRawUnsafe(`
          DELETE FROM item
          WHERE Uin = ? AND Itemid = ?
        `, validatedUin, validatedItemId);

        // Return deleted item info
        return {
          uin: currentItem.uin,
          itemId: currentItem.itemId,
          deleted: true,
          deletedAt: new Date().toISOString()
        };
      },
      {
        entityUin: validatedUin,
        entityItemId: validatedItemId,
        operation: 'DELETE',
        beforeState: currentItem,
        operatorId,
        operatorRole,
        reason: deleteData.reason,
        ipAddress,
        userAgent
      }
    );

    return res.status(200).json({
      success: true,
      data: {
        deleted: result.deleted,
        auditId: result.auditId,
        deletedItem: {
          uin: currentItem.uin,
          itemId: currentItem.itemId,
          itemNum: currentItem.itemNum,
          deletedAt: result.deletedAt
        }
      }
    });

  } catch (error) {
    console.error('Delete inventory item API error:', error);

    return res.status(500).json({
      error: '删除道具失败',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? (error as Error).message : '服务器内部错误'
    });
  }
}
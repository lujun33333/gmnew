import { NextApiRequest, NextApiResponse } from 'next';
import { db } from '../../../../../src/lib/db';
import {
  InventoryQuerySchema,
  UinParamSchema,
  CreateInventoryItemSchema,
  formatValidationErrors
} from '../../../../../src/lib/validators/inventory';
import { z } from 'zod';
import { auditInventoryWrite, getCurrentInventoryState } from '../../../../../src/lib/audit-inventory';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Extract UIN from route parameters
  const { uin } = req.query;
  const uinResult = UinParamSchema.safeParse({ uin });

  if (!uinResult.success) {
    return res.status(400).json({
      error: 'UIN 参数无效',
      code: 'INVALID_UIN_PARAM',
      details: formatValidationErrors(uinResult.error)
    });
  }

  const { uin: validatedUin } = uinResult.data;

  if (req.method === 'GET') {
    return handleGetInventoryList(req, res, validatedUin);
  } else if (req.method === 'POST') {
    return handleCreateInventoryItem(req, res, validatedUin);
  } else {
    return res.status(405).json({
      error: '方法不被允许',
      code: 'METHOD_NOT_ALLOWED'
    });
  }
}

async function handleGetInventoryList(req: NextApiRequest, res: NextApiResponse, validatedUin: number) {
  try {
    // Parse and validate query parameters
    const queryParams = req.query;
    const queryResult = InventoryQuerySchema.safeParse(queryParams);

    if (!queryResult.success) {
      return res.status(400).json({
        error: '查询参数无效',
        code: 'INVALID_QUERY_PARAMS',
        details: formatValidationErrors(queryResult.error)
      });
    }

    const {
      page,
      limit,
      sortBy,
      sortOrder,
      itemType,
      status,
      warehouse,
      itemName,
      obtainTimeFrom,
      obtainTimeTo,
      itemNumMin,
      itemNumMax
    } = queryResult.data;

    // Calculate pagination
    const offset = (page - 1) * limit;

    // Build WHERE conditions for filters
    const whereConditions: string[] = ['i.Uin = ?'];
    const params: any[] = [validatedUin];

    // Add filters
    if (itemType !== undefined) {
      whereConditions.push('i.ItemType = ?');
      params.push(itemType);
    }

    if (status !== undefined) {
      whereConditions.push('i.Status = ?');
      params.push(status);
    }

    if (warehouse !== undefined) {
      whereConditions.push('i.WareHouse = ?');
      params.push(warehouse);
    }

    if (itemName) {
      whereConditions.push('def.Name LIKE ?');
      params.push(`%${itemName}%`);
    }

    if (obtainTimeFrom !== undefined) {
      whereConditions.push('i.ObtainTime >= ?');
      params.push(obtainTimeFrom);
    }

    if (obtainTimeTo !== undefined) {
      whereConditions.push('i.ObtainTime <= ?');
      params.push(obtainTimeTo);
    }

    if (itemNumMin !== undefined) {
      whereConditions.push('i.ItemNum >= ?');
      params.push(itemNumMin);
    }

    if (itemNumMax !== undefined) {
      whereConditions.push('i.ItemNum <= ?');
      params.push(itemNumMax);
    }

    const whereClause = whereConditions.join(' AND ');

    // Map sortBy to actual column names
    const sortColumnMap: Record<string, string> = {
      obtainTime: 'i.ObtainTime',
      itemNum: 'i.ItemNum',
      status: 'i.Status',
      itemId: 'i.Itemid'
    };

    const sortColumn = sortColumnMap[sortBy] || 'i.ObtainTime';
    const sortDirection = sortOrder === 'asc' ? 'ASC' : 'DESC';

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM item i
      LEFT JOIN itemallnew def ON i.Itemid = def.ID
      WHERE ${whereClause}
    `;

    const countResult = await db.$queryRawUnsafe(countQuery, ...params);
    const total = Number((countResult as any)[0]?.total || 0);

    // Get paginated data with ItemName join
    const dataQuery = `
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
      WHERE ${whereClause}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT ? OFFSET ?
    `;

    const items = await db.$queryRawUnsafe(dataQuery, ...params, limit, offset);

    // Format timestamps and handle null values
    const formattedItems = (items as any[]).map(item => ({
      uin: item.uin,
      itemId: item.itemId,
      itemNum: item.itemNum,
      availPeriod: item.availPeriod,
      status: item.status,
      obtainTime: item.obtainTime,
      otherAttribute: item.otherAttribute || '',
      itemType: item.itemType,
      warehouse: item.warehouse,
      currentEquipColorationPlanId: item.currentEquipColorationPlanId,
      createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
      updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : null,
      createdBy: item.createdBy,
      updatedBy: item.updatedBy,
      // Item definition data (from itemallnew)
      itemName: item.itemName || `道具 ${item.itemId}`,
      itemTypeDescription: item.itemTypeDescription,
      itemDescription: item.itemDescription
    }));

    // Calculate pagination metadata
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    // Return paginated response
    return res.status(200).json({
      success: true,
      data: {
        items: formattedItems,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext,
          hasPrev
        },
        filters: {
          uin: validatedUin,
          itemType,
          status,
          warehouse,
          itemName,
          obtainTimeFrom,
          obtainTimeTo,
          itemNumMin,
          itemNumMax
        },
        sorting: {
          sortBy,
          sortOrder
        }
      }
    });

  } catch (error) {
    console.error('Inventory list API error:', error);

    return res.status(500).json({
      error: '获取背包列表失败',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? (error as Error).message : '服务器内部错误'
    });
  }
}

async function handleCreateInventoryItem(req: NextApiRequest, res: NextApiResponse, validatedUin: number) {
  try {
    // Parse and validate request body
    const body = req.body;
    const createData = { ...body, uin: validatedUin };
    const validation = CreateInventoryItemSchema.safeParse(createData);

    if (!validation.success) {
      return res.status(400).json({
        error: '请求数据无效',
        code: 'INVALID_CREATE_DATA',
        details: formatValidationErrors(validation.error)
      });
    }

    const validatedData = validation.data;

    // Check if item already exists
    const existingItem = await getCurrentInventoryState(validatedUin, validatedData.itemId);

    const operatorId = req.headers['x-operator-id']?.toString() || 'system';
    const operatorRole = req.headers['x-operator-role']?.toString() || 'admin';
    const userAgent = req.headers['user-agent'] || '';
    const ipAddress = req.headers['x-forwarded-for']?.toString() || req.headers['x-real-ip']?.toString() || req.socket?.remoteAddress || '127.0.0.1';

    if (existingItem) {
      // Item exists - merge quantities (delta operation)
      const newQuantity = existingItem.itemNum + validatedData.itemNum;

      const result = await auditInventoryWrite(
        async () => {
          // Update existing item with merged quantity
          await db.$queryRawUnsafe(`
            UPDATE item
            SET ItemNum = ?, updatedAt = NOW(), updatedBy = ?
            WHERE Uin = ? AND Itemid = ?
          `, newQuantity, operatorId, validatedUin, validatedData.itemId);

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
          `, validatedUin, validatedData.itemId);

          const items = updatedResult as any[];
          return items[0];
        },
        {
          entityUin: validatedUin,
          entityItemId: validatedData.itemId,
          operation: 'UPDATE',
          beforeState: existingItem,
          operatorId,
          operatorRole,
          reason: validatedData.reason || `合并道具数量，增加 ${validatedData.itemNum} 个`,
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

      return res.status(200).json({
        success: true,
        data: {
          item: formattedItem,
          auditId: result.auditId,
          merged: true,
          previousQuantity: existingItem.itemNum,
          newQuantity: result.itemNum
        }
      });

    } else {
      // Item doesn't exist - create new item
      const currentTime = Math.floor(Date.now() / 1000);
      const obtainTime = validatedData.obtainTime || currentTime;

      const result = await auditInventoryWrite(
        async () => {
          // Insert new item
          await db.$queryRawUnsafe(`
            INSERT INTO item (
              Uin, Itemid, ItemNum, AvailPeriod, Status, ObtainTime,
              OtherAttribute, ItemType, WareHouse, CurrentEquipColorationPlanId,
              createdAt, createdBy
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)
          `,
            validatedData.uin,
            validatedData.itemId,
            validatedData.itemNum,
            validatedData.availPeriod,
            validatedData.status,
            obtainTime,
            validatedData.otherAttribute,
            validatedData.itemType,
            validatedData.warehouse,
            validatedData.currentEquipColorationPlanId,
            operatorId
          );

          // Return created item with ItemName
          const createdResult = await db.$queryRawUnsafe(`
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
          `, validatedUin, validatedData.itemId);

          const items = createdResult as any[];
          return items[0];
        },
        {
          entityUin: validatedUin,
          entityItemId: validatedData.itemId,
          operation: 'CREATE',
          operatorId,
          operatorRole,
          reason: validatedData.reason || `创建新道具，数量 ${validatedData.itemNum}`,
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

      return res.status(201).json({
        success: true,
        data: {
          item: formattedItem,
          auditId: result.auditId,
          merged: false
        }
      });
    }

  } catch (error) {
    console.error('Create inventory item API error:', error);

    return res.status(500).json({
      error: '创建道具失败',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? (error as Error).message : '服务器内部错误'
    });
  }
}
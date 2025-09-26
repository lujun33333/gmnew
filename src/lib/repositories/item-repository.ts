import { db } from '../db'
import { ItemAllNew, Prisma } from '@prisma/client'

export interface ItemSearchParams {
  kw?: string
  type?: string
  mess?: string
  page: number
  pageSize: number
  sortBy?: 'id' | 'name' | 'type'
  sortOrder?: 'asc' | 'desc'
}

export interface ItemSearchResult {
  items: ItemAllNew[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface CreateItemData {
  type: string
  mess: string
  name: string
}

export interface UpdateItemData {
  type?: string
  mess?: string
  name?: string
}

export interface BatchUpdateData {
  type?: string
  mess?: string
}

export interface BatchUpdateResult {
  updatedCount: number
  updatedItems: ItemAllNew[]
}

export class ItemRepository {
  /**
   * 分页查询道具列表，支持关键词、类型和描述筛选及排序
   */
  async findMany(params: ItemSearchParams): Promise<ItemSearchResult> {
    const { kw, type, mess, page, pageSize, sortBy = 'id', sortOrder = 'desc' } = params
    const skip = (page - 1) * pageSize

    // 构建查询条件
    const where: Prisma.ItemAllNewWhereInput = {}

    if (kw) {
      where.OR = [
        { id: { equals: parseInt(kw) || 0 } },
        { name: { contains: kw } }
      ]
    }

    if (type) {
      where.type = { equals: type }
    }

    if (mess) {
      where.mess = { contains: mess }
    }

    // 构建排序条件
    const orderBy: Prisma.ItemAllNewOrderByWithRelationInput = {}
    orderBy[sortBy] = sortOrder

    // 并行执行查询和计数
    const [items, total] = await Promise.all([
      db.itemAllNew.findMany({
        where,
        orderBy,
        skip,
        take: pageSize
      }),
      db.itemAllNew.count({ where })
    ])

    const totalPages = Math.ceil(total / pageSize)

    return {
      items,
      total,
      page,
      pageSize,
      totalPages
    }
  }

  /**
   * 根据ID查询单个道具
   */
  async findById(id: number): Promise<ItemAllNew | null> {
    return await db.itemAllNew.findUnique({
      where: { id }
    })
  }

  /**
   * 创建新道具
   */
  async create(data: CreateItemData): Promise<ItemAllNew> {
    return await db.itemAllNew.create({
      data
    })
  }

  /**
   * 更新道具信息
   */
  async update(id: number, data: UpdateItemData): Promise<ItemAllNew> {
    return await db.itemAllNew.update({
      where: { id },
      data
    })
  }

  /**
   * 删除道具
   */
  async delete(id: number): Promise<ItemAllNew> {
    return await db.itemAllNew.delete({
      where: { id }
    })
  }

  /**
   * 检查道具是否存在
   */
  async exists(id: number): Promise<boolean> {
    const count = await db.itemAllNew.count({
      where: { id }
    })
    return count > 0
  }

  /**
   * 获取所有道具类型
   */
  async getUniqueTypes(): Promise<string[]> {
    const result = await db.itemAllNew.findMany({
      select: { type: true },
      distinct: ['type'],
      orderBy: { type: 'asc' }
    })
    return result.map(item => item.type).filter(Boolean)
  }

  /**
   * 批量查询道具（用于关联查询）
   */
  async findByIds(ids: number[]): Promise<ItemAllNew[]> {
    return await db.itemAllNew.findMany({
      where: {
        id: { in: ids }
      },
      orderBy: { id: 'asc' }
    })
  }

  /**
   * 获取道具统计信息
   */
  async getStats(): Promise<{
    total: number
    typeCount: number
    recentlyCreated: number
    recentlyUpdated: number
  }> {
    const [total, typeResult] = await Promise.all([
      db.itemAllNew.count(),
      db.itemAllNew.findMany({
        select: { type: true },
        distinct: ['type']
      })
    ])

    // 由于数据库表没有时间戳字段，设置默认统计值
    const recentlyCreated = 0
    const recentlyUpdated = 0

    return {
      total,
      typeCount: typeResult.length,
      recentlyCreated,
      recentlyUpdated
    }
  }

  /**
   * 批量更新道具
   */
  async batchUpdate(itemIds: number[], data: BatchUpdateData): Promise<BatchUpdateResult> {
    // 构建更新数据，与单个更新方法保持一致，允许空字符串
    const updateData: any = {}
    if (data.type !== undefined) {
      updateData.type = data.type
    }
    if (data.mess !== undefined) {
      updateData.mess = data.mess
    }

    // 如果没有任何更新字段，抛出错误
    if (Object.keys(updateData).length === 0) {
      throw new Error('没有提供有效的更新字段')
    }

    // 执行批量更新并获取更新后的记录
    const [updateResult, updatedItems] = await Promise.all([
      db.itemAllNew.updateMany({
        where: {
          id: { in: itemIds }
        },
        data: updateData
      }),
      db.itemAllNew.findMany({
        where: {
          id: { in: itemIds }
        },
        orderBy: { id: 'asc' }
      })
    ])

    return {
      updatedCount: updateResult.count,
      updatedItems
    }
  }

  /**
   * 批量删除道具
   */
  async batchDelete(itemIds: number[]): Promise<{ deletedCount: number }> {
    const deleteResult = await db.itemAllNew.deleteMany({
      where: {
        id: { in: itemIds }
      }
    })

    return {
      deletedCount: deleteResult.count
    }
  }
}

// 单例实例
export const itemRepository = new ItemRepository()
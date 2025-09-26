import { UserSession } from '../rbac'
import { ItemRepository, ItemSearchParams, ItemSearchResult, CreateItemData, UpdateItemData, BatchUpdateData, BatchUpdateResult } from '../repositories/item-repository'
import { auditItemOperation, checkIdempotency } from '../audit'
import { ItemAllNew } from '@prisma/client'
import { NextRequest } from 'next/server'
import { v4 as uuidv4 } from 'uuid'

export interface ItemServiceCreateParams {
  data: CreateItemData
  reason: string
  user: UserSession
  idempotencyKey?: string
  request?: NextRequest
}

export interface ItemServiceUpdateParams {
  id: number
  data: UpdateItemData
  reason: string
  user: UserSession
  idempotencyKey?: string
  request?: NextRequest
}

export interface ItemServiceDeleteParams {
  id: number
  reason: string
  user: UserSession
  idempotencyKey?: string
  request?: NextRequest
}

export interface ItemServiceBatchUpdateParams {
  itemIds: number[]
  updates: BatchUpdateData
  reason: string
  user: UserSession
  idempotencyKey?: string
  request?: NextRequest
}

export interface ItemServiceBatchDeleteParams {
  itemIds: number[]
  reason: string
  user: UserSession
  idempotencyKey?: string
  request?: NextRequest
}

export class ItemService {
  private itemRepository: ItemRepository

  constructor(itemRepository?: ItemRepository) {
    this.itemRepository = itemRepository || new ItemRepository()
  }

  /**
   * 分页查询道具列表
   */
  async findMany(params: ItemSearchParams): Promise<ItemSearchResult> {
    this.validateSearchParams(params)
    return await this.itemRepository.findMany(params)
  }

  /**
   * 根据ID查询道具
   */
  async findById(id: number): Promise<ItemAllNew | null> {
    this.validateId(id)
    return await this.itemRepository.findById(id)
  }

  /**
   * 创建道具 (带审计)
   */
  async create(params: ItemServiceCreateParams): Promise<ItemAllNew> {
    const { data, reason, user, request } = params
    const idempotencyKey = params.idempotencyKey || uuidv4()

    // 验证输入数据
    this.validateCreateData(data)
    this.validateReason(reason)

    // 检查幂等性
    if (await checkIdempotency(idempotencyKey)) {
      throw new Error('操作已执行，请勿重复提交')
    }

    // 执行创建操作并记录审计
    return await auditItemOperation(
      async () => {
        return await this.itemRepository.create(data)
      },
      {
        operationType: 'CREATE',
        recordId: 0, // 创建时ID未知，使用0占位
        reason,
        beforeData: null,
        afterData: data,
        user,
        idempotencyKey,
        request
      }
    )
  }

  /**
   * 更新道具 (带审计)
   */
  async update(params: ItemServiceUpdateParams): Promise<ItemAllNew> {
    const { id, data, reason, user, request } = params
    const idempotencyKey = params.idempotencyKey || uuidv4()

    // 验证输入数据
    this.validateId(id)
    this.validateUpdateData(data)
    this.validateReason(reason)

    // 检查幂等性
    if (await checkIdempotency(idempotencyKey)) {
      throw new Error('操作已执行，请勿重复提交')
    }

    // 检查道具是否存在
    const existingItem = await this.itemRepository.findById(id)
    if (!existingItem) {
      throw new Error(`道具不存在: ID ${id}`)
    }

    // 执行更新操作并记录审计
    return await auditItemOperation(
      async () => {
        return await this.itemRepository.update(id, data)
      },
      {
        operationType: 'UPDATE',
        recordId: id,
        reason,
        beforeData: existingItem,
        afterData: { ...existingItem, ...data },
        user,
        idempotencyKey,
        request
      }
    )
  }

  /**
   * 删除道具 (带审计)
   */
  async delete(params: ItemServiceDeleteParams): Promise<ItemAllNew> {
    const { id, reason, user, request } = params
    const idempotencyKey = params.idempotencyKey || uuidv4()

    // 验证输入数据
    this.validateId(id)
    this.validateReason(reason)

    // 检查幂等性
    if (await checkIdempotency(idempotencyKey)) {
      throw new Error('操作已执行，请勿重复提交')
    }

    // 检查道具是否存在
    const existingItem = await this.itemRepository.findById(id)
    if (!existingItem) {
      throw new Error(`道具不存在: ID ${id}`)
    }

    // 执行删除操作并记录审计
    return await auditItemOperation(
      async () => {
        return await this.itemRepository.delete(id)
      },
      {
        operationType: 'DELETE',
        recordId: id,
        reason,
        beforeData: existingItem,
        afterData: null,
        user,
        idempotencyKey,
        request
      }
    )
  }

  /**
   * 检查道具是否存在
   */
  async exists(id: number): Promise<boolean> {
    this.validateId(id)
    return await this.itemRepository.exists(id)
  }

  /**
   * 获取所有道具类型
   */
  async getUniqueTypes(): Promise<string[]> {
    return await this.itemRepository.getUniqueTypes()
  }

  /**
   * 批量查询道具
   */
  async findByIds(ids: number[]): Promise<ItemAllNew[]> {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error('ID列表不能为空')
    }

    if (ids.length > 1000) {
      throw new Error('单次查询ID数量不能超过1000个')
    }

    for (const id of ids) {
      this.validateId(id)
    }

    return await this.itemRepository.findByIds(ids)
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
    return await this.itemRepository.getStats()
  }

  /**
   * 批量更新道具 (带审计)
   */
  async batchUpdate(params: ItemServiceBatchUpdateParams): Promise<BatchUpdateResult> {
    const { itemIds, updates, reason, user, request } = params
    const idempotencyKey = params.idempotencyKey || uuidv4()

    // 验证输入数据
    this.validateBatchUpdateData(itemIds, updates, reason)

    // 检查幂等性
    if (await checkIdempotency(idempotencyKey)) {
      throw new Error('操作已执行，请勿重复提交')
    }

    // 验证所有道具是否存在
    const existingItems = await this.itemRepository.findByIds(itemIds)
    if (existingItems.length !== itemIds.length) {
      const missingIds = itemIds.filter(id => !existingItems.find(item => item.id === id))
      throw new Error(`道具不存在: ID ${missingIds.join(', ')}`)
    }

    // 执行批量更新并记录审计
    return await auditItemOperation(
      async () => {
        return await this.itemRepository.batchUpdate(itemIds, updates)
      },
      {
        operationType: 'UPDATE',
        recordId: itemIds[0], // 使用第一个道具的ID作为记录ID
        reason: `批量更新操作: ${reason}`,
        beforeData: existingItems,
        afterData: { itemIds, updates },
        user,
        idempotencyKey,
        request
      }
    )
  }

  /**
   * 批量删除道具 (带审计)
   */
  async batchDelete(params: ItemServiceBatchDeleteParams): Promise<{ deletedCount: number }> {
    const { itemIds, reason, user, request } = params
    const idempotencyKey = params.idempotencyKey || uuidv4()

    // 验证输入数据
    this.validateBatchDeleteData(itemIds, reason)

    // 检查幂等性
    if (await checkIdempotency(idempotencyKey)) {
      throw new Error('操作已执行，请勿重复提交')
    }

    // 验证所有道具是否存在
    const existingItems = await this.itemRepository.findByIds(itemIds)
    if (existingItems.length !== itemIds.length) {
      const missingIds = itemIds.filter(id => !existingItems.find(item => item.id === id))
      throw new Error(`道具不存在: ID ${missingIds.join(', ')}`)
    }

    // 执行批量删除并记录审计
    return await auditItemOperation(
      async () => {
        return await this.itemRepository.batchDelete(itemIds)
      },
      {
        operationType: 'DELETE',
        recordId: itemIds[0], // 使用第一个道具的ID作为记录ID
        reason: `批量删除操作: ${reason}`,
        beforeData: existingItems,
        afterData: null,
        user,
        idempotencyKey,
        request
      }
    )
  }

  // 私有验证方法

  private validateId(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error('道具ID必须是正整数')
    }
  }

  private validateSearchParams(params: ItemSearchParams): void {
    const { page, pageSize, kw, type, mess, sortBy, sortOrder } = params

    if (!Number.isInteger(page) || page < 1) {
      throw new Error('页码必须是正整数')
    }

    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      throw new Error('每页数量必须在1-100之间')
    }

    if (kw !== undefined && typeof kw !== 'string') {
      throw new Error('关键词必须是字符串')
    }

    if (kw && kw.length > 50) {
      throw new Error('关键词长度不能超过50个字符')
    }

    if (type !== undefined && typeof type !== 'string') {
      throw new Error('类型必须是字符串')
    }

    if (type && type.length > 50) {
      throw new Error('类型长度不能超过50个字符')
    }

    if (mess !== undefined && typeof mess !== 'string') {
      throw new Error('描述筛选必须是字符串')
    }

    if (mess && mess.length > 50) {
      throw new Error('描述筛选长度不能超过50个字符')
    }

    if (sortBy !== undefined && !['id', 'name', 'type'].includes(sortBy)) {
      throw new Error('排序字段必须是id、name或type')
    }

    if (sortOrder !== undefined && !['asc', 'desc'].includes(sortOrder)) {
      throw new Error('排序方向必须是asc或desc')
    }
  }

  private validateCreateData(data: CreateItemData): void {
    if (!data || typeof data !== 'object') {
      throw new Error('创建数据不能为空')
    }

    if (!data.name || typeof data.name !== 'string') {
      throw new Error('道具名称不能为空')
    }

    if (data.name.length > 255) {
      throw new Error('道具名称长度不能超过255个字符')
    }

    if (!data.type || typeof data.type !== 'string') {
      throw new Error('道具类型不能为空')
    }

    if (data.type.length > 255) {
      throw new Error('道具类型长度不能超过255个字符')
    }

    if (!data.mess || typeof data.mess !== 'string') {
      throw new Error('道具描述不能为空')
    }

    if (data.mess.length > 255) {
      throw new Error('道具描述长度不能超过255个字符')
    }
  }

  private validateUpdateData(data: UpdateItemData): void {
    if (!data || typeof data !== 'object') {
      throw new Error('更新数据不能为空')
    }

    if (Object.keys(data).length === 0) {
      throw new Error('更新数据不能为空')
    }

    if (data.name !== undefined) {
      if (!data.name || typeof data.name !== 'string') {
        throw new Error('道具名称不能为空')
      }
      if (data.name.length > 255) {
        throw new Error('道具名称长度不能超过255个字符')
      }
    }

    if (data.type !== undefined) {
      if (!data.type || typeof data.type !== 'string') {
        throw new Error('道具类型不能为空')
      }
      if (data.type.length > 255) {
        throw new Error('道具类型长度不能超过255个字符')
      }
    }

    if (data.mess !== undefined) {
      if (!data.mess || typeof data.mess !== 'string') {
        throw new Error('道具描述不能为空')
      }
      if (data.mess.length > 255) {
        throw new Error('道具描述长度不能超过255个字符')
      }
    }
  }

  private validateReason(reason: string): void {
    if (!reason || typeof reason !== 'string') {
      throw new Error('操作原因不能为空')
    }

    if (reason.length < 2) {
      throw new Error('操作原因至少需要2个字符')
    }

    if (reason.length > 500) {
      throw new Error('操作原因长度不能超过500个字符')
    }
  }

  private validateBatchUpdateData(itemIds: number[], updates: BatchUpdateData, reason: string): void {
    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      throw new Error('道具ID列表不能为空')
    }

    if (itemIds.length > 100) {
      throw new Error('单次最多只能修改100个道具')
    }

    for (const id of itemIds) {
      this.validateId(id)
    }

    if (!updates || typeof updates !== 'object') {
      throw new Error('更新数据不能为空')
    }

    if (updates.type === undefined && updates.mess === undefined) {
      throw new Error('至少需要提供一个更新字段')
    }

    if (updates.type !== undefined) {
      if (typeof updates.type !== 'string') {
        throw new Error('道具类型必须是字符串')
      }
      if (updates.type.length > 255) {
        throw new Error('道具类型长度不能超过255个字符')
      }
    }

    if (updates.mess !== undefined) {
      if (typeof updates.mess !== 'string') {
        throw new Error('道具描述必须是字符串')
      }
      if (updates.mess.length > 255) {
        throw new Error('道具描述长度不能超过255个字符')
      }
    }

    this.validateReason(reason)
  }

  private validateBatchDeleteData(itemIds: number[], reason: string): void {
    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      throw new Error('道具ID列表不能为空')
    }

    if (itemIds.length > 50) {
      throw new Error('单次最多只能删除50个道具')
    }

    for (const id of itemIds) {
      this.validateId(id)
    }

    this.validateReason(reason)
  }
}

// 单例实例
export const itemService = new ItemService()
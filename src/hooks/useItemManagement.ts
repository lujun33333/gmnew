/**
 * 道具管理Hook
 * 处理道具相关的数据获取、状态管理和操作
 */

import { useState, useEffect, useCallback } from 'react'
import { ItemAllNew } from '@prisma/client'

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

export interface ItemStats {
  total: number
  typeCount: number
  recentlyCreated: number
  recentlyUpdated: number
}

export interface CreateItemData {
  name: string
  type: string
  mess: string
  reason: string
  idempotencyKey?: string
}

export interface UpdateItemData {
  name?: string
  type?: string
  mess?: string
  reason: string
  idempotencyKey?: string
}

export interface DeleteItemData {
  reason: string
  idempotencyKey?: string
}

export interface BatchUpdateData {
  type?: string
  mess?: string
  reason: string
  idempotencyKey?: string
}

export interface BatchDeleteData {
  reason: string
  idempotencyKey?: string
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export function useItemManagement() {
  const [items, setItems] = useState<ItemAllNew[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0
  })
  const [loading, setLoading] = useState(false)
  const [searchParams, setSearchParams] = useState<ItemSearchParams>({
    page: 1,
    pageSize: 20
  })
  const [types, setTypes] = useState<string[]>([])
  const [stats, setStats] = useState<ItemStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  // API调用函数
  const apiCall = useCallback(async <T>(
    url: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> => {
    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`)
      }

      return data
    } catch (err) {
      console.error('API调用失败:', err)
      throw err instanceof Error ? err : new Error('网络请求失败')
    }
  }, [])

  // 搜索道具
  const searchItems = useCallback(async (params: ItemSearchParams) => {
    setLoading(true)
    setError(null)

    try {
      const queryParams = new URLSearchParams({
        page: params.page.toString(),
        pageSize: params.pageSize.toString(),
      })

      if (params.kw) queryParams.append('kw', params.kw)
      if (params.type) queryParams.append('type', params.type)
      if (params.mess) queryParams.append('mess', params.mess)
      if (params.sortBy) queryParams.append('sortBy', params.sortBy)
      if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder)

      const response = await apiCall<ItemSearchResult>(
        `/api/items?${queryParams.toString()}`
      )

      if (response.success && response.data) {
        setItems(response.data.items)
        setPagination({
          page: response.data.page,
          pageSize: response.data.pageSize,
          total: response.data.total,
          totalPages: response.data.totalPages
        })
        setSearchParams(params)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '搜索失败')
      setItems([])
      setPagination({ page: 1, pageSize: 20, total: 0, totalPages: 0 })
    } finally {
      setLoading(false)
    }
  }, [apiCall])

  // 获取道具详情
  const getItemById = useCallback(async (id: number): Promise<ItemAllNew | null> => {
    try {
      const response = await apiCall<ItemAllNew>(`/api/items/${id}`)
      return response.success && response.data ? response.data : null
    } catch (err) {
      console.error('获取道具详情失败:', err)
      return null
    }
  }, [apiCall])

  // 创建道具
  const createItem = useCallback(async (data: CreateItemData): Promise<boolean> => {
    try {
      const response = await apiCall<ItemAllNew>('/api/items', {
        method: 'POST',
        body: JSON.stringify(data),
      })

      if (response.success) {
        // 刷新当前页面
        await searchItems(searchParams)
        return true
      }
      return false
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败')
      return false
    }
  }, [apiCall, searchParams, searchItems])

  // 更新道具
  const updateItem = useCallback(async (
    id: number,
    data: UpdateItemData
  ): Promise<boolean> => {
    try {
      const response = await apiCall<ItemAllNew>(`/api/items/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      })

      if (response.success) {
        // 刷新当前页面
        await searchItems(searchParams)
        return true
      } else {
        // API调用成功但业务逻辑失败，抛出错误而不是返回false
        const errorMessage = response.error || '更新失败'
        setError(errorMessage)
        throw new Error(errorMessage)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '更新失败'
      setError(errorMessage)
      throw err instanceof Error ? err : new Error(errorMessage)
    }
  }, [apiCall, searchParams, searchItems])

  // 删除道具
  const deleteItem = useCallback(async (
    id: number,
    data: DeleteItemData
  ): Promise<boolean> => {
    try {
      const response = await apiCall<ItemAllNew>(`/api/items/${id}`, {
        method: 'DELETE',
        body: JSON.stringify(data),
      })

      if (response.success) {
        // 如果当前页只有一条数据且不是第一页，返回上一页
        if (items.length === 1 && pagination.page > 1) {
          await searchItems({
            ...searchParams,
            page: pagination.page - 1
          })
        } else {
          // 刷新当前页面
          await searchItems(searchParams)
        }
        return true
      }
      return false
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败')
      return false
    }
  }, [apiCall, searchParams, searchItems, items.length, pagination.page])

  // 批量查询道具
  const getItemsByIds = useCallback(async (ids: number[]): Promise<ItemAllNew[]> => {
    try {
      const response = await apiCall<ItemAllNew[]>('/api/items/batch', {
        method: 'POST',
        body: JSON.stringify({ ids }),
      })

      return response.success && response.data ? response.data : []
    } catch (err) {
      console.error('批量查询道具失败:', err)
      return []
    }
  }, [apiCall])

  // 获取道具类型
  const fetchTypes = useCallback(async () => {
    try {
      const response = await apiCall<string[]>('/api/items/types')
      if (response.success && response.data) {
        setTypes(response.data)
      }
    } catch (err) {
      console.error('获取道具类型失败:', err)
    }
  }, [apiCall])

  // 获取统计信息
  const fetchStats = useCallback(async () => {
    try {
      const response = await apiCall<ItemStats>('/api/items/stats')
      if (response.success && response.data) {
        setStats(response.data)
      }
    } catch (err) {
      console.error('获取统计信息失败:', err)
    }
  }, [apiCall])

  // 刷新数据
  const refreshData = useCallback(async () => {
    await Promise.all([
      searchItems(searchParams),
      fetchTypes(),
      fetchStats()
    ])
  }, [searchParams, searchItems, fetchTypes, fetchStats])

  // 初始化数据加载
  useEffect(() => {
    const initializeData = async () => {
      await Promise.all([
        searchItems({ page: 1, pageSize: 20 }),
        fetchTypes(),
        fetchStats()
      ])
    }

    initializeData()
  }, []) // 仅在组件挂载时执行

  // 批量更新道具
  const batchUpdateItems = useCallback(async (
    itemIds: number[],
    data: BatchUpdateData
  ): Promise<boolean> => {
    try {
      const response = await apiCall('/api/items/batch', {
        method: 'PUT',
        body: JSON.stringify({
          itemIds,
          updates: {
            type: data.type,
            mess: data.mess
          },
          reason: data.reason,
          idempotencyKey: data.idempotencyKey
        }),
      })

      if (response.success) {
        // 刷新当前页面
        await searchItems(searchParams)
        return true
      } else {
        // API调用成功但业务逻辑失败，抛出错误而不是返回false
        const errorMessage = response.error || '批量更新失败'
        setError(errorMessage)
        throw new Error(errorMessage)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '批量更新失败'
      setError(errorMessage)
      throw err instanceof Error ? err : new Error(errorMessage)
    }
  }, [apiCall, searchParams, searchItems])

  // 批量删除道具
  const batchDeleteItems = useCallback(async (
    itemIds: number[],
    data: BatchDeleteData
  ): Promise<boolean> => {
    try {
      const response = await apiCall('/api/items/batch', {
        method: 'DELETE',
        body: JSON.stringify({
          itemIds,
          reason: data.reason,
          idempotencyKey: data.idempotencyKey
        }),
      })

      if (response.success) {
        // 刷新当前页面
        await searchItems(searchParams)
        return true
      }
      return false
    } catch (err) {
      setError(err instanceof Error ? err.message : '批量删除失败')
      return false
    }
  }, [apiCall, searchParams, searchItems])

  // 清除错误
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    // 数据
    items,
    pagination,
    searchParams,
    types,
    stats,

    // 状态
    loading,
    error,

    // 操作函数
    searchItems,
    getItemById,
    createItem,
    updateItem,
    deleteItem,
    getItemsByIds,
    refreshData,
    clearError,

    // 工具函数
    fetchTypes,
    fetchStats,

    // 批量操作
    batchUpdateItems,
    batchDeleteItems
  }
}
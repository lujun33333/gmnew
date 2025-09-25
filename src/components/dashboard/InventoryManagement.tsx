'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Edit, Eye, Trash2, Search, Plus, RefreshCw, Settings, X, Package, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/utils'

interface InventoryItem {
  uin: number
  itemId: number
  itemNum: number
  availPeriod: number
  status: number
  obtainTime: number
  otherAttribute: any
  itemType: number
  warehouse: number
  currentEquipColorationPlanId?: number
  createdAt: string | null
  updatedAt: string | null
  createdBy: string
  updatedBy: string
  itemName: string
  itemTypeDescription?: string
  itemDescription?: string
}

interface SearchParams {
  page: number
  limit: number
  sortBy: 'obtainTime' | 'itemNum' | 'itemId' | 'status'
  sortOrder: 'asc' | 'desc'
  itemType?: number
  status?: number
  warehouse?: number
  itemName?: string
  itemNumMin?: number
  itemNumMax?: number
}

interface ColumnConfig {
  key: keyof InventoryItem
  label: string
  minWidth: string
  sortable?: boolean
  adminOnly?: boolean
  format?: (value: any) => string
}

const AVAILABLE_COLUMNS: ColumnConfig[] = [
  { key: 'itemId', label: '道具ID', minWidth: '80px', sortable: true },
  { key: 'itemName', label: '道具名称', minWidth: '120px' },
  { key: 'itemNum', label: '数量', minWidth: '80px', sortable: true, format: (value) => value?.toLocaleString() },
  { key: 'itemType', label: '类型', minWidth: '80px' },
  { key: 'status', label: '状态', minWidth: '60px', format: (value) => value === 1 ? '正常' : '异常' },
  { key: 'warehouse', label: '仓库', minWidth: '60px' },
  { key: 'availPeriod', label: '有效期', minWidth: '100px', format: (value) => value === -1 ? '永久' : formatDate(value * 1000) },
  { key: 'obtainTime', label: '获得时间', minWidth: '120px', sortable: true, format: (value) => formatDate(value * 1000) },
  { key: 'currentEquipColorationPlanId', label: '染色方案', minWidth: '80px', adminOnly: true, format: (value) => value || '-' },
  { key: 'createdBy', label: '创建者', minWidth: '80px', adminOnly: true },
  { key: 'updatedBy', label: '更新者', minWidth: '80px', adminOnly: true },
]

const DEFAULT_VISIBLE_COLUMNS = ['itemId', 'itemName', 'itemNum', 'itemType', 'status', 'availPeriod', 'obtainTime']


export function InventoryManagement({ userRole }: { userRole: 'viewer' | 'editor' | 'admin' }) {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentUin, setCurrentUin] = useState<string>('')
  const [uinError, setUinError] = useState<string>('')

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  })

  const [searchParams, setSearchParams] = useState<SearchParams>({
    page: 1,
    limit: 20,
    sortBy: 'obtainTime',
    sortOrder: 'desc'
  })

  const [searchForm, setSearchForm] = useState({
    itemName: '',
    itemType: '',
    status: '',
    warehouse: '',
    itemNumMin: '',
    itemNumMax: ''
  })

  const [visibleColumns, setVisibleColumns] = useState<string[]>(DEFAULT_VISIBLE_COLUMNS)
  const [showColumnSettings, setShowColumnSettings] = useState(false)

  // 对话框状态
  const [showViewDialog, setShowViewDialog] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)

  // 表单状态
  const [addForm, setAddForm] = useState({
    itemId: '',
    itemNum: '1',
    availPeriod: '-1',
    status: '1',
    itemType: '1',
    warehouse: '0',
    currentEquipColorationPlanId: '',
    otherAttribute: '',
    reason: ''
  })

  const [editForm, setEditForm] = useState({
    itemNum: '',
    itemNumDelta: '',
    availPeriod: '',
    status: '',
    warehouse: '',
    currentEquipColorationPlanId: '',
    otherAttribute: '',
    reason: '',
    useAbsoluteValue: false
  })

  const [deleteReason, setDeleteReason] = useState('')

  // UIN验证
  const validateUin = (uin: string): boolean => {
    const uinRegex = /^\d{4,12}$/
    return uinRegex.test(uin.trim())
  }

  // 获取道具数据
  const fetchItems = async (uin: string, params: SearchParams) => {
    if (!uin) return

    try {
      setLoading(true)
      setError(null)

      const queryParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          queryParams.append(key, value.toString())
        }
      })

      const apiUrl = `/api/players/${uin}/inventory?${queryParams}`
      console.log('Fetching inventory from:', apiUrl)

      const response = await fetch(apiUrl)
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || `HTTP ${response.status}: 获取背包数据失败`)
      }

      setItems(result.data.items || [])
      setPagination(result.data.pagination || {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false
      })
    } catch (error) {
      setError(error instanceof Error ? error.message : '获取背包数据失败')
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  // 处理UIN提交
  const handleUinSubmit = () => {
    if (!validateUin(currentUin)) {
      setUinError('UIN格式无效，请输入4-12位数字')
      return
    }

    setUinError('')
    const newParams = { ...searchParams, page: 1 }
    setSearchParams(newParams)
    fetchItems(currentUin, newParams)
  }

  // 处理搜索
  const handleSearch = () => {
    if (!currentUin) {
      setError('请先输入UIN')
      return
    }

    const newParams = {
      ...searchParams,
      page: 1,
      itemName: searchForm.itemName || undefined,
      itemType: searchForm.itemType ? parseInt(searchForm.itemType) : undefined,
      status: searchForm.status ? parseInt(searchForm.status) : undefined,
      warehouse: searchForm.warehouse ? parseInt(searchForm.warehouse) : undefined,
      itemNumMin: searchForm.itemNumMin ? parseInt(searchForm.itemNumMin) : undefined,
      itemNumMax: searchForm.itemNumMax ? parseInt(searchForm.itemNumMax) : undefined,
    }
    setSearchParams(newParams)
    fetchItems(currentUin, newParams)
  }

  // 重置搜索
  const handleReset = () => {
    setSearchForm({
      itemName: '',
      itemType: '',
      status: '',
      warehouse: '',
      itemNumMin: '',
      itemNumMax: ''
    })
    const newParams = {
      page: 1,
      limit: 20,
      sortBy: 'obtainTime' as const,
      sortOrder: 'desc' as const
    }
    setSearchParams(newParams)
    if (currentUin) {
      fetchItems(currentUin, newParams)
    }
  }

  // 分页处理
  const handlePageChange = (newPage: number) => {
    const newParams = { ...searchParams, page: newPage }
    setSearchParams(newParams)
    if (currentUin) {
      fetchItems(currentUin, newParams)
    }
  }

  // 排序处理
  const handleSort = (field: 'obtainTime' | 'itemNum' | 'itemId' | 'status') => {
    const newOrder = searchParams.sortBy === field && searchParams.sortOrder === 'asc' ? 'desc' : 'asc'
    const newParams = { ...searchParams, sortBy: field, sortOrder: newOrder, page: 1 }
    setSearchParams(newParams)
    if (currentUin) {
      fetchItems(currentUin, newParams)
    }
  }

  // 列设置相关
  const getAvailableColumns = () => {
    return AVAILABLE_COLUMNS.filter(col => !col.adminOnly || userRole === 'admin')
  }

  const getVisibleColumnConfigs = () => {
    return getAvailableColumns().filter(col => visibleColumns.includes(col.key))
  }

  const toggleColumn = (columnKey: string) => {
    setVisibleColumns(prev => {
      if (prev.includes(columnKey)) {
        return prev.filter(key => key !== columnKey)
      } else {
        return [...prev, columnKey]
      }
    })
  }

  const resetColumns = () => {
    setVisibleColumns(DEFAULT_VISIBLE_COLUMNS)
  }

  // 对话框操作
  const handleView = (item: InventoryItem) => {
    setSelectedItem(item)
    setShowViewDialog(true)
  }

  const handleAdd = () => {
    setAddForm({
      itemId: '',
      itemNum: '1',
      availPeriod: '-1',
      status: '1',
      itemType: '1',
      warehouse: '0',
      currentEquipColorationPlanId: '',
      otherAttribute: '',
      reason: ''
    })
    setShowAddDialog(true)
  }

  const handleEdit = (item: InventoryItem) => {
    setSelectedItem(item)
    setEditForm({
      itemNum: item.itemNum.toString(),
      itemNumDelta: '',
      availPeriod: item.availPeriod.toString(),
      status: item.status.toString(),
      warehouse: item.warehouse.toString(),
      currentEquipColorationPlanId: item.currentEquipColorationPlanId?.toString() || '',
      otherAttribute: typeof item.otherAttribute === 'string' ? item.otherAttribute : JSON.stringify(item.otherAttribute),
      reason: '',
      useAbsoluteValue: true
    })
    setShowEditDialog(true)
  }

  const handleDelete = (item: InventoryItem) => {
    setSelectedItem(item)
    setDeleteReason('')
    setShowDeleteDialog(true)
  }

  // 提交操作
  const handleAddSubmit = async () => {
    if (!currentUin) return

    try {
      const response = await fetch(`/api/players/${currentUin}/inventory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uin: parseInt(currentUin),
          itemId: parseInt(addForm.itemId),
          itemNum: parseInt(addForm.itemNum),
          availPeriod: parseInt(addForm.availPeriod),
          status: parseInt(addForm.status),
          itemType: parseInt(addForm.itemType),
          warehouse: parseInt(addForm.warehouse),
          currentEquipColorationPlanId: addForm.currentEquipColorationPlanId ? parseInt(addForm.currentEquipColorationPlanId) : undefined,
          otherAttribute: addForm.otherAttribute || '',
          reason: addForm.reason
        })
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.message || '添加道具失败')
      }

      setShowAddDialog(false)
      fetchItems(currentUin, searchParams)
    } catch (error) {
      setError(error instanceof Error ? error.message : '添加道具失败')
    }
  }

  const handleEditSubmit = async () => {
    if (!selectedItem || !currentUin) return

    try {
      const updateData: any = {
        reason: editForm.reason
      }

      if (editForm.useAbsoluteValue) {
        if (editForm.itemNum) updateData.itemNum = parseInt(editForm.itemNum)
      } else {
        if (editForm.itemNumDelta) updateData.itemNumDelta = parseInt(editForm.itemNumDelta)
      }

      if (editForm.availPeriod) updateData.availPeriod = parseInt(editForm.availPeriod)
      if (editForm.status) updateData.status = parseInt(editForm.status)
      if (editForm.warehouse) updateData.warehouse = parseInt(editForm.warehouse)
      if (editForm.currentEquipColorationPlanId) {
        updateData.currentEquipColorationPlanId = parseInt(editForm.currentEquipColorationPlanId)
      }
      if (editForm.otherAttribute) updateData.otherAttribute = editForm.otherAttribute

      const response = await fetch(`/api/players/${currentUin}/inventory/${selectedItem.itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.message || '更新道具失败')
      }

      setShowEditDialog(false)
      fetchItems(currentUin, searchParams)
    } catch (error) {
      setError(error instanceof Error ? error.message : '更新道具失败')
    }
  }

  const handleDeleteSubmit = async () => {
    if (!selectedItem || !currentUin) return

    try {
      const response = await fetch(`/api/players/${currentUin}/inventory/${selectedItem.itemId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: deleteReason })
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.message || '删除道具失败')
      }

      setShowDeleteDialog(false)
      fetchItems(currentUin, searchParams)
    } catch (error) {
      setError(error instanceof Error ? error.message : '删除道具失败')
    }
  }

  // 分页控件渲染
  const renderPagination = () => {
    const pages = []
    const maxVisiblePages = 5
    const startPage = Math.max(1, pagination.page - Math.floor(maxVisiblePages / 2))
    const endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1)

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <Button
          key={i}
          variant={i === pagination.page ? 'default' : 'ghost'}
          size="sm"
          onClick={() => handlePageChange(i)}
          className={`mx-1 glass-button ${i === pagination.page ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : ''}`}
        >
          {i}
        </Button>
      )
    }

    return (
      <div className="flex items-center justify-center space-x-2 py-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handlePageChange(1)}
          disabled={pagination.page === 1}
          className="glass-button"
        >
          首页
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handlePageChange(pagination.page - 1)}
          disabled={pagination.page === 1}
          className="glass-button"
        >
          上一页
        </Button>
        {pages}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handlePageChange(pagination.page + 1)}
          disabled={pagination.page === pagination.totalPages}
          className="glass-button"
        >
          下一页
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handlePageChange(pagination.totalPages)}
          disabled={pagination.page === pagination.totalPages}
          className="glass-button"
        >
          末页
        </Button>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* 工具栏 */}
      <div className="flex-shrink-0 glass-surface rounded-lg p-4 mb-4">
        <div className="space-y-4">
          {/* UIN输入区域 */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  placeholder="请输入玩家UIN (4-12位数字)"
                  value={currentUin}
                  onChange={(e) => {
                    setCurrentUin(e.target.value.trim())
                    if (uinError && e.target.value.trim()) {
                      setUinError('')
                    }
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleUinSubmit()
                    }
                  }}
                  className={cn(
                    "glass-input text-lg h-12",
                    uinError && "border-red-500/50 focus:border-red-500"
                  )}
                />
                {uinError && (
                  <div className="flex items-center mt-2 text-sm text-red-400">
                    <AlertCircle className="w-4 h-4 mr-1" />
                    {uinError}
                  </div>
                )}
              </div>
              <Button
                onClick={handleUinSubmit}
                disabled={!currentUin}
                className="glass-button bg-blue-600/20 border-blue-500/30 text-blue-400 hover:bg-blue-500/30 h-12 px-8"
              >
                <Search className="w-4 h-4 mr-2" />
                查看背包
              </Button>
            </div>

            {currentUin && (
              <div className="text-sm text-muted-foreground">
                当前查看: UIN {currentUin} 的背包道具
              </div>
            )}
          </div>

          {/* 搜索筛选区域 - 仅在有UIN时显示 */}
          {currentUin && (
            <>
              <div className="border-t border-white/10 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                  <Input
                    placeholder="道具名称"
                    value={searchForm.itemName}
                    onChange={(e) => setSearchForm({ ...searchForm, itemName: e.target.value })}
                    className="glass-input"
                  />
                  <Input
                    placeholder="道具类型"
                    type="number"
                    value={searchForm.itemType}
                    onChange={(e) => setSearchForm({ ...searchForm, itemType: e.target.value })}
                    className="glass-input"
                  />
                  <select
                    value={searchForm.status}
                    onChange={(e) => setSearchForm({ ...searchForm, status: e.target.value })}
                    className="glass-input h-10"
                  >
                    <option value="">全部状态</option>
                    <option value="0">异常</option>
                    <option value="1">正常</option>
                  </select>
                  <Input
                    placeholder="仓库ID"
                    type="number"
                    value={searchForm.warehouse}
                    onChange={(e) => setSearchForm({ ...searchForm, warehouse: e.target.value })}
                    className="glass-input"
                  />
                  <Input
                    placeholder="最少数量"
                    type="number"
                    value={searchForm.itemNumMin}
                    onChange={(e) => setSearchForm({ ...searchForm, itemNumMin: e.target.value })}
                    className="glass-input"
                  />
                  <Input
                    placeholder="最多数量"
                    type="number"
                    value={searchForm.itemNumMax}
                    onChange={(e) => setSearchForm({ ...searchForm, itemNumMax: e.target.value })}
                    className="glass-input"
                  />
                </div>

                {/* 操作按钮 */}
                <div className="flex flex-wrap gap-2 mt-4">
                  <Button variant="ghost" onClick={handleSearch} className="glass-button flex items-center gap-2">
                    <Search className="w-4 h-4" />
                    搜索
                  </Button>
                  <Button variant="ghost" onClick={handleReset} className="glass-button flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    重置
                  </Button>
                  <Button variant="ghost" onClick={() => setShowColumnSettings(true)} className="glass-button flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    列设置
                  </Button>
                  {(userRole === 'editor' || userRole === 'admin') && currentUin && (
                    <Button variant="ghost" onClick={handleAdd} className="glass-button flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      添加道具
                    </Button>
                  )}
                </div>

                {/* 统计信息 */}
                <div className="text-sm text-muted-foreground">
                  共 {pagination.total} 个道具，第 {pagination.page} 页 / 共 {pagination.totalPages} 页
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 列设置弹窗 */}
      {showColumnSettings && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="glass-surface rounded-lg p-6 border border-white/20 max-w-2xl w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">列显示设置</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowColumnSettings(false)} className="glass-button">
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
              {getAvailableColumns().map(column => (
                <label key={column.key} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleColumns.includes(column.key)}
                    onChange={() => toggleColumn(column.key)}
                    className="rounded border-white/20 bg-transparent text-blue-500 focus:ring-blue-500/20"
                  />
                  <span className="text-sm">{column.label}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={resetColumns} className="glass-button">
                重置默认
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowColumnSettings(false)} className="glass-button">
                完成
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 主要内容区域 */}
      {!currentUin ? (
        /* 空状态 - 未输入UIN */
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center glass-surface rounded-lg p-8 max-w-md">
            <Package className="w-16 h-16 text-blue-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">背包管理</h3>
            <p className="text-muted-foreground mb-4">
              请在上方输入玩家UIN来查看和管理该玩家的背包道具
            </p>
            <div className="glass-surface rounded-lg p-3">
              <span className="text-sm text-blue-400">支持查看、添加、编辑、删除道具</span>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* 错误提示 */}
          {error && (
            <div className="flex-shrink-0 glass-surface border border-red-500/20 rounded-lg p-4 mb-4">
              <p className="text-red-400 text-center">{error}</p>
            </div>
          )}

          {/* 数据表格 */}
          <div className="flex-1 glass-surface rounded-lg overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                <span>加载中...</span>
              </div>
            ) : (
              <div className="h-full overflow-auto">
                <table className="w-full min-w-max text-sm">
                  <thead className="sticky top-0 glass-surface border-b border-white/10">
                    <tr>
                      {getVisibleColumnConfigs().map(column => (
                        <th
                          key={column.key}
                          className={`px-3 py-3 text-left text-xs font-medium whitespace-nowrap ${column.minWidth ? `min-w-[${column.minWidth}]` : ''} ${
                            column.sortable ? 'cursor-pointer hover:bg-white/5 transition-colors' : ''
                          }`}
                          onClick={column.sortable ? () => handleSort(column.key as 'obtainTime' | 'itemNum' | 'itemId' | 'status') : undefined}
                        >
                          {column.label} {column.sortable && searchParams.sortBy === column.key && (searchParams.sortOrder === 'asc' ? '↑' : '↓')}
                        </th>
                      ))}
                      <th className="px-3 py-3 text-center text-xs font-medium whitespace-nowrap min-w-[120px]">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={`${item.uin}-${item.itemId}`} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        {getVisibleColumnConfigs().map(column => {
                          const value = item[column.key]
                          const displayValue = column.format ? column.format(value) : value?.toString() || '-'

                          return (
                            <td
                              key={column.key}
                              className={`px-3 py-2 text-xs whitespace-nowrap ${
                                column.key === 'itemId' ? 'font-mono' : ''
                              } ${
                                column.key === 'itemName' ? 'max-w-[120px] truncate' : ''
                              }`}
                              title={column.key === 'itemName' ? value?.toString() : undefined}
                            >
                              {displayValue}
                            </td>
                          )
                        })}
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleView(item)} className="glass-button">
                              <Eye className="w-4 h-4" />
                            </Button>
                            {(userRole === 'editor' || userRole === 'admin') && (
                              <Button variant="ghost" size="sm" onClick={() => handleEdit(item)} className="glass-button">
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                            {userRole === 'admin' && (
                              <Button variant="ghost" size="sm" onClick={() => handleDelete(item)} className="glass-button text-red-400 hover:text-red-300 hover:bg-red-500/10">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {items.length === 0 && !loading && currentUin && (
                  <div className="text-center py-8 text-muted-foreground">
                    该玩家暂无背包道具
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 分页控制 */}
          {pagination.totalPages > 1 && (
            <div className="flex-shrink-0">
              {renderPagination()}
            </div>
          )}
        </>
      )}

      {/* 查看道具对话框 */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="glass-surface border-white/20 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-blue-400" />
              查看道具详情
            </DialogTitle>
            <DialogDescription>
              查看道具 {selectedItem?.itemName || selectedItem?.itemId} 的完整信息
            </DialogDescription>
          </DialogHeader>

          {selectedItem && (
            <div className="grid grid-cols-2 gap-4 py-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">道具ID</label>
                <div className="mt-1 font-mono text-foreground">{selectedItem.itemId}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">道具名称</label>
                <div className="mt-1 text-foreground">{selectedItem.itemName}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">数量</label>
                <div className="mt-1 text-foreground">{selectedItem.itemNum.toLocaleString()}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">道具类型</label>
                <div className="mt-1 text-foreground">{selectedItem.itemType}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">状态</label>
                <div className="mt-1">
                  <Badge variant={selectedItem.status === 1 ? 'default' : 'destructive'}>
                    {selectedItem.status === 1 ? '正常' : '异常'}
                  </Badge>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">仓库</label>
                <div className="mt-1 text-foreground">{selectedItem.warehouse}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">有效期</label>
                <div className="mt-1 text-foreground">
                  {selectedItem.availPeriod === -1 ? '永久' : formatDate(selectedItem.availPeriod * 1000)}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">获得时间</label>
                <div className="mt-1 text-foreground">{formatDate(selectedItem.obtainTime * 1000)}</div>
              </div>
              {selectedItem.currentEquipColorationPlanId && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">染色方案ID</label>
                  <div className="mt-1 text-foreground">{selectedItem.currentEquipColorationPlanId}</div>
                </div>
              )}
              <div className="col-span-2">
                <label className="text-sm font-medium text-muted-foreground">其他属性</label>
                <div className="mt-1 text-xs font-mono bg-white/5 p-3 rounded border">
                  {typeof selectedItem.otherAttribute === 'string'
                    ? selectedItem.otherAttribute || '无'
                    : JSON.stringify(selectedItem.otherAttribute, null, 2)}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">创建者</label>
                <div className="mt-1 text-foreground">{selectedItem.createdBy}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">更新者</label>
                <div className="mt-1 text-foreground">{selectedItem.updatedBy}</div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 添加道具对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="glass-surface border-white/20 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-green-400" />
              添加新道具
            </DialogTitle>
            <DialogDescription>
              为 UIN {currentUin} 添加新的背包道具
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">道具ID *</label>
                <Input
                  type="number"
                  placeholder="道具ID"
                  value={addForm.itemId}
                  onChange={(e) => setAddForm({ ...addForm, itemId: e.target.value })}
                  className="glass-input mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">数量 *</label>
                <Input
                  type="number"
                  placeholder="数量"
                  value={addForm.itemNum}
                  onChange={(e) => setAddForm({ ...addForm, itemNum: e.target.value })}
                  className="glass-input mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">道具类型</label>
                <Input
                  type="number"
                  placeholder="道具类型"
                  value={addForm.itemType}
                  onChange={(e) => setAddForm({ ...addForm, itemType: e.target.value })}
                  className="glass-input mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">仓库</label>
                <Input
                  type="number"
                  placeholder="仓库ID"
                  value={addForm.warehouse}
                  onChange={(e) => setAddForm({ ...addForm, warehouse: e.target.value })}
                  className="glass-input mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">状态</label>
                <select
                  value={addForm.status}
                  onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}
                  className="glass-input mt-1"
                >
                  <option value="1">正常</option>
                  <option value="0">异常</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">有效期</label>
                <Input
                  type="number"
                  placeholder="-1为永久"
                  value={addForm.availPeriod}
                  onChange={(e) => setAddForm({ ...addForm, availPeriod: e.target.value })}
                  className="glass-input mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">染色方案ID</label>
              <Input
                type="number"
                placeholder="染色方案ID (可选)"
                value={addForm.currentEquipColorationPlanId}
                onChange={(e) => setAddForm({ ...addForm, currentEquipColorationPlanId: e.target.value })}
                className="glass-input mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">其他属性</label>
              <Input
                placeholder="JSON格式或字符串"
                value={addForm.otherAttribute}
                onChange={(e) => setAddForm({ ...addForm, otherAttribute: e.target.value })}
                className="glass-input mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">操作原因</label>
              <Input
                placeholder="添加道具的原因"
                value={addForm.reason}
                onChange={(e) => setAddForm({ ...addForm, reason: e.target.value })}
                className="glass-input mt-1"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              onClick={handleAddSubmit}
              disabled={!addForm.itemId || !addForm.itemNum}
              className="glass-button bg-green-600/20 border-green-500/30 text-green-400 hover:bg-green-500/30"
            >
              添加道具
            </Button>
            <Button
              variant="ghost"
              onClick={() => setShowAddDialog(false)}
              className="glass-button"
            >
              取消
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 编辑道具对话框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="glass-surface border-white/20 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-yellow-400" />
              编辑道具
            </DialogTitle>
            <DialogDescription>
              编辑道具 {selectedItem?.itemName || selectedItem?.itemId} 的信息
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* 数量编辑模式选择 */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">数量编辑模式</label>
              <div className="mt-2 space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    checked={editForm.useAbsoluteValue}
                    onChange={() => setEditForm({ ...editForm, useAbsoluteValue: true, itemNumDelta: '' })}
                    className="text-blue-500"
                  />
                  <span className="text-sm">绝对值</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    checked={!editForm.useAbsoluteValue}
                    onChange={() => setEditForm({ ...editForm, useAbsoluteValue: false, itemNum: '' })}
                    className="text-blue-500"
                  />
                  <span className="text-sm">增量</span>
                </label>
              </div>
            </div>

            {/* 数量输入 */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">
                {editForm.useAbsoluteValue ? '新数量' : '数量变化'}
              </label>
              <div className="flex items-center gap-2 mt-1">
                {selectedItem && (
                  <span className="text-xs text-muted-foreground">
                    当前: {selectedItem.itemNum}
                  </span>
                )}
                <Input
                  type="number"
                  placeholder={editForm.useAbsoluteValue ? "新数量" : "+10 或 -5"}
                  value={editForm.useAbsoluteValue ? editForm.itemNum : editForm.itemNumDelta}
                  onChange={(e) => {
                    if (editForm.useAbsoluteValue) {
                      setEditForm({ ...editForm, itemNum: e.target.value })
                    } else {
                      setEditForm({ ...editForm, itemNumDelta: e.target.value })
                    }
                  }}
                  className="glass-input flex-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">状态</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="glass-input mt-1"
                >
                  <option value="">保持不变</option>
                  <option value="1">正常</option>
                  <option value="0">异常</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">仓库</label>
                <Input
                  type="number"
                  placeholder="仓库ID"
                  value={editForm.warehouse}
                  onChange={(e) => setEditForm({ ...editForm, warehouse: e.target.value })}
                  className="glass-input mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">有效期</label>
              <Input
                type="number"
                placeholder="-1为永久"
                value={editForm.availPeriod}
                onChange={(e) => setEditForm({ ...editForm, availPeriod: e.target.value })}
                className="glass-input mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">染色方案ID</label>
              <Input
                type="number"
                placeholder="染色方案ID"
                value={editForm.currentEquipColorationPlanId}
                onChange={(e) => setEditForm({ ...editForm, currentEquipColorationPlanId: e.target.value })}
                className="glass-input mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">其他属性</label>
              <Input
                placeholder="JSON格式或字符串"
                value={editForm.otherAttribute}
                onChange={(e) => setEditForm({ ...editForm, otherAttribute: e.target.value })}
                className="glass-input mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground">操作原因 *</label>
              <Input
                placeholder="编辑道具的原因"
                value={editForm.reason}
                onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                className="glass-input mt-1"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              onClick={handleEditSubmit}
              disabled={!editForm.reason}
              className="glass-button bg-yellow-600/20 border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/30"
            >
              保存修改
            </Button>
            <Button
              variant="ghost"
              onClick={() => setShowEditDialog(false)}
              className="glass-button"
            >
              取消
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 删除道具确认对话框 */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="glass-surface border-white/20 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <Trash2 className="w-5 h-5" />
              删除道具确认
            </DialogTitle>
            <DialogDescription>
              您即将删除道具 {selectedItem?.itemName || selectedItem?.itemId}，此操作不可撤销。
            </DialogDescription>
          </DialogHeader>

          {selectedItem && (
            <div className="py-4">
              <div className="glass-surface rounded-lg p-4 border border-red-500/20">
                <div className="text-sm space-y-2">
                  <div>道具ID: <span className="font-mono">{selectedItem.itemId}</span></div>
                  <div>道具名称: {selectedItem.itemName}</div>
                  <div>当前数量: {selectedItem.itemNum.toLocaleString()}</div>
                  <div>状态: {selectedItem.status === 1 ? '正常' : '异常'}</div>
                </div>
              </div>

              <div className="mt-4">
                <label className="text-sm font-medium text-muted-foreground">删除原因 *</label>
                <Input
                  placeholder="请输入删除原因"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="glass-input mt-1"
                />
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              onClick={handleDeleteSubmit}
              disabled={!deleteReason}
              className="glass-button bg-red-600/20 border-red-500/30 text-red-400 hover:bg-red-500/30"
            >
              确认删除
            </Button>
            <Button
              variant="ghost"
              onClick={() => setShowDeleteDialog(false)}
              className="glass-button"
            >
              取消
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
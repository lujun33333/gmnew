/**
 * 道具管理组件 - Dashboard集成版本
 * 作为道具管理页面的包装组件，集成到UnifiedDashboard中
 */

'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Package,
  Search,
  Plus,
  Filter,
  RefreshCw,
  Download,
  Eye,
  Edit3,
  Trash2,
  X
} from 'lucide-react'
import { ItemList } from '@/components/items/ItemList'
import { ItemCreateDialog } from '@/components/items/ItemCreateDialog'
import { ItemEditDialog } from '@/components/items/ItemEditDialog'
import { ItemViewDialog } from '@/components/items/ItemViewDialog'
import { ItemDeleteDialog } from '@/components/items/ItemDeleteDialog'
import { ItemBatchToolbar } from '@/components/items/ItemBatchToolbar'
import { ItemBatchEditDialog, BatchEditData } from '@/components/items/ItemBatchEditDialog'
import { useItemManagement } from '@/hooks/useItemManagement'
import { ItemAllNew } from '@prisma/client'

interface ItemManagementProps {
  userRole: 'viewer' | 'editor' | 'admin'
}

export function ItemManagement({ userRole }: ItemManagementProps) {
  const {
    items,
    pagination,
    loading,
    searchParams,
    types,
    stats,
    searchItems,
    createItem,
    updateItem,
    deleteItem,
    refreshData,
    batchUpdateItems,
    batchDeleteItems
  } = useItemManagement()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [messQuery, setMessQuery] = useState('')
  const [sortBy, setSortBy] = useState<'id' | 'name' | 'type'>('id')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showViewDialog, setShowViewDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedItem, setSelectedItem] = useState<ItemAllNew | null>(null)

  // 批量操作状态
  const [selectedItems, setSelectedItems] = useState<number[]>([])
  const [showBatchSelect, setShowBatchSelect] = useState(false)
  const [showBatchEditDialog, setShowBatchEditDialog] = useState(false)
  const [selectedItemsData, setSelectedItemsData] = useState<ItemAllNew[]>([])

  // 搜索处理
  const handleSearch = () => {
    searchItems({
      kw: searchQuery.trim() || undefined,
      type: selectedType || undefined,
      mess: messQuery.trim() || undefined,
      sortBy,
      sortOrder,
      page: 1,
      pageSize: 20
    })
  }

  // 重置搜索
  const handleReset = () => {
    setSearchQuery('')
    setSelectedType('')
    setMessQuery('')
    searchItems({
      page: 1,
      pageSize: 20
    })
  }

  // 页面变化
  const handlePageChange = (page: number) => {
    searchItems({
      ...searchParams,
      sortBy,
      sortOrder,
      page
    })
  }

  // 处理排序
  const handleSort = (newSortBy: 'id' | 'name' | 'type') => {
    let newSortOrder: 'asc' | 'desc' = 'desc'

    // 如果点击的是当前排序列，则切换排序方向
    if (sortBy === newSortBy) {
      newSortOrder = sortOrder === 'asc' ? 'desc' : 'asc'
    } else {
      // 如果点击的是新列，默认使用降序（除了ID列，ID列默认升序）
      newSortOrder = newSortBy === 'id' ? 'desc' : 'asc'
    }

    setSortBy(newSortBy)
    setSortOrder(newSortOrder)

    // 立即执行搜索
    searchItems({
      kw: searchQuery.trim() || undefined,
      type: selectedType || undefined,
      mess: messQuery.trim() || undefined,
      sortBy: newSortBy,
      sortOrder: newSortOrder,
      page: 1,
      pageSize: 20
    })
  }

  // 查看道具详情
  const handleViewItem = (item: ItemAllNew) => {
    setSelectedItem(item)
    setShowViewDialog(true)
  }

  // 编辑道具
  const handleEditItem = (item: ItemAllNew) => {
    setSelectedItem(item)
    setShowEditDialog(true)
  }

  // 删除道具
  const handleDeleteItem = (item: ItemAllNew) => {
    setSelectedItem(item)
    setShowDeleteDialog(true)
  }

  // 创建道具成功
  const handleCreateSuccess = () => {
    setShowCreateDialog(false)
    refreshData()
  }

  // 编辑道具成功
  const handleEditSuccess = () => {
    setShowEditDialog(false)
    setSelectedItem(null)
    refreshData()
  }

  // 删除道具成功
  const handleDeleteSuccess = () => {
    setShowDeleteDialog(false)
    setSelectedItem(null)
    refreshData()
  }

  // 导出功能（示例）
  const handleExport = () => {
    alert('导出功能开发中...')
  }

  // 键盘事件处理
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  // 权限检查
  const canCreate = userRole === 'editor' || userRole === 'admin'
  const canEdit = userRole === 'editor' || userRole === 'admin'
  const canDelete = userRole === 'admin'

  // 批量操作处理函数
  const handleToggleBatchSelect = () => {
    setShowBatchSelect(!showBatchSelect)
    setSelectedItems([])
    setSelectedItemsData([])
  }

  const handleSelectItems = (itemIds: number[]) => {
    setSelectedItems(itemIds)
    // 获取选中的道具数据
    const selectedData = items.filter(item => itemIds.includes(item.id))
    setSelectedItemsData(selectedData)
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const currentPageItemIds = items.map(item => item.id)
      const newSelectedItems = [...new Set([...selectedItems, ...currentPageItemIds])]
      setSelectedItems(newSelectedItems)
      const selectedData = items.filter(item => newSelectedItems.includes(item.id))
      setSelectedItemsData([...selectedItemsData, ...items])
    } else {
      const currentPageItemIds = items.map(item => item.id)
      const newSelectedItems = selectedItems.filter(id => !currentPageItemIds.includes(id))
      setSelectedItems(newSelectedItems)
      const selectedData = selectedItemsData.filter(item => !currentPageItemIds.includes(item.id))
      setSelectedItemsData(selectedData)
    }
  }

  const handleClearSelection = () => {
    setSelectedItems([])
    setSelectedItemsData([])
  }

  const handleBatchEdit = () => {
    if (selectedItems.length === 0) {
      alert('请先选择要修改的道具')
      return
    }
    setShowBatchEditDialog(true)
  }

  const handleBatchEditConfirm = async (data: BatchEditData) => {
    try {
      await batchUpdateItems(selectedItems, {
        type: data.type || undefined,
        mess: data.mess || undefined,
        reason: data.reason
      })

      // batchUpdateItems成功时返回true，失败时会抛出异常
      alert(`成功修改了 ${selectedItems.length} 个道具`)
      handleClearSelection()
      setShowBatchEditDialog(false)
      return true
    } catch (error) {
      console.error('批量修改失败:', error)
      alert('批量修改失败：' + (error instanceof Error ? error.message : '未知错误'))
      return false
    }
  }

  return (
    <div className="space-y-6">
      {/* 页面标题和统计 */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center space-x-2">
              <Package className="h-8 w-8 text-primary" />
              <span>道具管理</span>
            </h2>
            <p className="text-muted-foreground">
              管理游戏道具库存，支持查看、创建、编辑和删除操作
            </p>
          </div>
          <div className="flex space-x-2">
            <Button
              onClick={handleExport}
              variant="outline"
              size="sm"
              className="glass-button"
            >
              <Download className="h-4 w-4 mr-2" />
              导出数据
            </Button>
            <Button
              onClick={handleToggleBatchSelect}
              variant={showBatchSelect ? "default" : "outline"}
              size="sm"
              className="glass-button"
            >
              {showBatchSelect ? (
                <>
                  <X className="h-4 w-4 mr-2" />
                  退出批量
                </>
              ) : (
                <>
                  <Edit3 className="h-4 w-4 mr-2" />
                  批量修改
                </>
              )}
            </Button>
            {canCreate && (
              <Button
                onClick={() => setShowCreateDialog(true)}
                size="sm"
                className="glass-button"
              >
                <Plus className="h-4 w-4 mr-2" />
                新增道具
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 统计卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card variant="glass" className="glass-shine">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">总道具数</p>
                  <p className="text-2xl font-bold text-foreground">
                    {stats.total.toLocaleString()}
                  </p>
                </div>
                <Package className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card variant="glass" className="glass-shine">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">道具类型</p>
                  <p className="text-2xl font-bold text-foreground">
                    {stats.typeCount}
                  </p>
                </div>
                <Filter className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card variant="glass" className="glass-shine">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">今日新增</p>
                  <p className="text-2xl font-bold text-foreground">
                    {stats.recentlyCreated}
                  </p>
                </div>
                <Plus className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card variant="glass" className="glass-shine">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">今日更新</p>
                  <p className="text-2xl font-bold text-foreground">
                    {stats.recentlyUpdated}
                  </p>
                </div>
                <Edit3 className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 搜索和筛选 */}
      <Card variant="glass" className="glass-shine">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Search className="h-5 w-5" />
            <span>搜索筛选</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* ID/名称搜索 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">ID/名称搜索</label>
              <Input
                placeholder="输入道具ID或名称..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="glass-input"
              />
            </div>

            {/* 类型筛选 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">道具类型</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3 py-2 bg-background/50 border border-border rounded-md text-foreground glass-input"
              >
                <option value="">全部类型</option>
                {types.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* 描述搜索 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">描述搜索</label>
              <Input
                placeholder="搜索道具描述..."
                value={messQuery}
                onChange={(e) => setMessQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="glass-input"
              />
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-center space-x-3">
            <Button onClick={handleSearch} className="glass-button">
              <Search className="h-4 w-4 mr-2" />
              搜索
            </Button>
            <Button
              onClick={handleReset}
              variant="outline"
              className="glass-button"
            >
              重置
            </Button>
            <Button
              onClick={refreshData}
              variant="outline"
              size="icon"
              className="glass-button"
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {/* 快速筛选标签 */}
          {types.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-muted-foreground">快速筛选:</span>
              {types.slice(0, 8).map((type) => (
                <Badge
                  key={type}
                  variant={selectedType === type ? "default" : "secondary"}
                  className="cursor-pointer glass-badge"
                  onClick={() => {
                    setSelectedType(selectedType === type ? '' : type)
                  }}
                >
                  {type}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 批量操作工具栏 */}
      {showBatchSelect && (
        <ItemBatchToolbar
          selectedCount={selectedItems.length}
          onBatchEdit={handleBatchEdit}
          onClearSelection={handleClearSelection}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      )}

      {/* 道具列表 */}
      <ItemList
        items={items}
        pagination={pagination}
        loading={loading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        selectedItems={selectedItems}
        showBatchSelect={showBatchSelect}
        onPageChange={handlePageChange}
        onSort={handleSort}
        onSelectItems={handleSelectItems}
        onSelectAll={handleSelectAll}
        onViewItem={handleViewItem}
        onEditItem={canEdit ? handleEditItem : undefined}
        onDeleteItem={canDelete ? handleDeleteItem : undefined}
      />

      {/* 对话框 */}
      {canCreate && (
        <ItemCreateDialog
          open={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleCreateSuccess}
          types={types}
        />
      )}

      {selectedItem && (
        <>
          {canEdit && (
            <ItemEditDialog
              open={showEditDialog}
              onClose={() => {
                setShowEditDialog(false)
                setSelectedItem(null)
              }}
              onSuccess={handleEditSuccess}
              item={selectedItem}
              types={types}
            />
          )}

          <ItemViewDialog
            open={showViewDialog}
            onClose={() => {
              setShowViewDialog(false)
              setSelectedItem(null)
            }}
            item={selectedItem}
          />

          {canDelete && (
            <ItemDeleteDialog
              open={showDeleteDialog}
              onClose={() => {
                setShowDeleteDialog(false)
                setSelectedItem(null)
              }}
              onSuccess={handleDeleteSuccess}
              item={selectedItem}
            />
          )}
        </>
      )}

      {/* 批量修改对话框 */}
      <ItemBatchEditDialog
        open={showBatchEditDialog}
        onClose={() => setShowBatchEditDialog(false)}
        onConfirm={handleBatchEditConfirm}
        selectedItems={selectedItemsData}
        types={types}
        loading={loading}
      />
    </div>
  )
}
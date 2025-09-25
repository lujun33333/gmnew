'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Edit, Eye, Trash2, Search, Plus, RefreshCw, Settings, X } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { GENDER_LABELS, SECPWD_STATUS_LABELS, SPECL_EFFECT_LABELS } from '@/lib/constants'

interface BaseInfoRecord {
  Uin: number
  NickName: string
  Gender: 0 | 1
  Experience: number
  SuperMoney: bigint
  Money: number
  TotalHonor: number
  Charm: number
  DanceExp: number
  Coupons: number
  RegTime: number
  Signature?: string
  BugletTalk?: number
  SecPwd?: string
  SecPwdStatus?: 0 | 1
  SpeclEffect?: 0 | 1
  QQ?: string
}

interface SearchParams {
  page: number
  pageSize: number
  sortBy: 'Uin' | 'Experience' | 'RegTime'
  sortDir: 'asc' | 'desc'
  uin?: string
  nickName?: string
  experience?: number
  money?: number
}

interface ColumnConfig {
  key: keyof BaseInfoRecord
  label: string
  minWidth: string
  sortable?: boolean
  adminOnly?: boolean
  format?: (value: any) => string
}

const AVAILABLE_COLUMNS: ColumnConfig[] = [
  { key: 'Uin', label: 'UIN', minWidth: '80px', sortable: true },
  { key: 'NickName', label: '昵称', minWidth: '100px' },
  { key: 'Gender', label: '性别', minWidth: '60px', format: (value) => GENDER_LABELS[value as 0 | 1] },
  { key: 'Experience', label: '经验值', minWidth: '80px', sortable: true, format: (value) => value?.toLocaleString() },
  { key: 'SuperMoney', label: '点卷', minWidth: '80px', adminOnly: true, format: (value) => value?.toString() },
  { key: 'Money', label: '金币', minWidth: '80px', adminOnly: true, format: (value) => value?.toLocaleString() },
  { key: 'TotalHonor', label: '荣誉值', minWidth: '80px', format: (value) => value?.toLocaleString() },
  { key: 'Charm', label: '魅力', minWidth: '60px', format: (value) => value?.toLocaleString() },
  { key: 'DanceExp', label: '舞力值', minWidth: '80px', format: (value) => value?.toLocaleString() },
  { key: 'Coupons', label: '消费券', minWidth: '80px', format: (value) => value?.toLocaleString() },
  { key: 'RegTime', label: '注册时间', minWidth: '100px', sortable: true, format: (value) => formatDate(value * 1000) },
  { key: 'Signature', label: '签名', minWidth: '120px', adminOnly: true, format: (value) => value || '-' },
  { key: 'BugletTalk', label: '喇叭聊天', minWidth: '90px', adminOnly: true, format: (value) => value || '-' },
  { key: 'SecPwdStatus', label: '密码状态', minWidth: '90px', adminOnly: true, format: (value) => value !== undefined ? SECPWD_STATUS_LABELS[value as 0 | 1] : '-' },
  { key: 'SpeclEffect', label: '巅峰赛效果', minWidth: '100px', adminOnly: true, format: (value) => value !== undefined ? SPECL_EFFECT_LABELS[value as 0 | 1] : '-' },
  { key: 'QQ', label: 'QQ', minWidth: '80px', adminOnly: true, format: (value) => value || '-' },
]

const DEFAULT_VISIBLE_COLUMNS = ['Uin', 'NickName', 'Gender', 'Experience', 'TotalHonor', 'RegTime']

interface PlayerManagementProps {
  userRole: 'viewer' | 'editor' | 'admin'
  onEdit?: (record: BaseInfoRecord) => void
  onView?: (record: BaseInfoRecord) => void
  onDelete?: (record: BaseInfoRecord) => void
  onCreate?: () => void
}

export function PlayerManagement({ userRole, onEdit, onView, onDelete, onCreate }: PlayerManagementProps) {
  const [records, setRecords] = useState<BaseInfoRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 100,
    total: 0,
    totalPages: 0
  })

  const [searchParams, setSearchParams] = useState<SearchParams>({
    page: 1,
    pageSize: 100,
    sortBy: 'Uin',
    sortDir: 'desc'
  })

  const [searchForm, setSearchForm] = useState({
    uin: '',
    nickName: '',
    experience: '',
    money: ''
  })

  const [visibleColumns, setVisibleColumns] = useState<string[]>(DEFAULT_VISIBLE_COLUMNS)
  const [showColumnSettings, setShowColumnSettings] = useState(false)

  const fetchRecords = async (params: SearchParams) => {
    try {
      setLoading(true)
      setError(null)

      const queryParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          queryParams.append(key, value.toString())
        }
      })

      const apiUrl = `/api/baseinfo?${queryParams}`
      console.log('Fetching data from:', apiUrl)

      const response = await fetch(apiUrl)
      const result = await response.json()

      console.log('API Response:', {
        status: response.status,
        ok: response.ok,
        result
      })

      if (!response.ok) {
        throw new Error(result.message || `HTTP ${response.status}: 获取数据失败`)
      }

      setRecords(result.data.records || [])
      setPagination(result.data.pagination || { page: 1, pageSize: 100, total: 0, totalPages: 0 })
    } catch (error) {
      setError(error instanceof Error ? error.message : '获取数据失败')
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRecords(searchParams)
  }, [searchParams])

  const handleSearch = () => {
    const newParams = {
      ...searchParams,
      page: 1,
      uin: searchForm.uin || undefined,
      nickName: searchForm.nickName || undefined,
      experience: searchForm.experience ? parseInt(searchForm.experience) : undefined,
      money: searchForm.money && userRole === 'admin' ? parseInt(searchForm.money) : undefined
    }
    setSearchParams(newParams)
  }

  const handleReset = () => {
    setSearchForm({ uin: '', nickName: '', experience: '', money: '' })
    setSearchParams({
      page: 1,
      pageSize: 100,
      sortBy: 'Uin',
      sortDir: 'desc'
    })
  }

  const handlePageChange = (newPage: number) => {
    setSearchParams({ ...searchParams, page: newPage })
  }

  const handleSort = (field: 'Uin' | 'Experience' | 'RegTime') => {
    const newDir = searchParams.sortBy === field && searchParams.sortDir === 'asc' ? 'desc' : 'asc'
    setSearchParams({ ...searchParams, sortBy: field, sortDir: newDir, page: 1 })
  }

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
          {/* 搜索表单 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              placeholder="搜索 UIN"
              value={searchForm.uin}
              onChange={(e) => setSearchForm({ ...searchForm, uin: e.target.value })}
              className="glass-input"
            />
            <Input
              placeholder="搜索昵称"
              value={searchForm.nickName}
              onChange={(e) => setSearchForm({ ...searchForm, nickName: e.target.value })}
              className="glass-input"
            />
            <Input
              placeholder="经验值"
              type="number"
              value={searchForm.experience}
              onChange={(e) => setSearchForm({ ...searchForm, experience: e.target.value })}
              className="glass-input"
            />
            {userRole === 'admin' && (
              <Input
                placeholder="金币数量"
                type="number"
                value={searchForm.money}
                onChange={(e) => setSearchForm({ ...searchForm, money: e.target.value })}
                className="glass-input"
              />
            )}
          </div>

          {/* 操作按钮 */}
          <div className="flex flex-wrap gap-2">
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
            {(userRole === 'editor' || userRole === 'admin') && onCreate && (
              <Button variant="ghost" onClick={onCreate} className="glass-button flex items-center gap-2">
                <Plus className="w-4 h-4" />
                新增
              </Button>
            )}
          </div>

          {/* 统计信息 */}
          <div className="text-sm text-muted-foreground">
            共 {pagination.total} 条记录，第 {pagination.page} 页 / 共 {pagination.totalPages} 页
          </div>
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
                      onClick={column.sortable ? () => handleSort(column.key as 'Uin' | 'Experience' | 'RegTime') : undefined}
                    >
                      {column.label} {column.sortable && searchParams.sortBy === column.key && (searchParams.sortDir === 'asc' ? '↑' : '↓')}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-center text-xs font-medium whitespace-nowrap min-w-[120px]">操作</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.Uin} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    {getVisibleColumnConfigs().map(column => {
                      const value = record[column.key]
                      const displayValue = column.format ? column.format(value) : value?.toString() || '-'

                      return (
                        <td
                          key={column.key}
                          className={`px-3 py-2 text-xs whitespace-nowrap ${
                            column.key === 'Uin' ? 'font-mono' : ''
                          } ${
                            column.key === 'NickName' || column.key === 'Signature' ? 'max-w-[120px] truncate' : ''
                          }`}
                          title={column.key === 'NickName' || column.key === 'Signature' ? value?.toString() : undefined}
                        >
                          {displayValue}
                        </td>
                      )
                    })}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        {onView && (
                          <Button variant="ghost" size="sm" onClick={() => onView(record)} className="glass-button">
                            <Eye className="w-4 h-4" />
                          </Button>
                        )}
                        {(userRole === 'editor' || userRole === 'admin') && onEdit && (
                          <Button variant="ghost" size="sm" onClick={() => onEdit(record)} className="glass-button">
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                        {userRole === 'admin' && onDelete && (
                          <Button variant="ghost" size="sm" onClick={() => onDelete(record)} className="glass-button text-red-400 hover:text-red-300 hover:bg-red-500/10">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {records.length === 0 && !loading && (
              <div className="text-center py-8 text-muted-foreground">
                没有找到符合条件的记录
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
    </div>
  )
}
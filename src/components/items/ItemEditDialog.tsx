/**
 * 道具编辑对话框组件
 */

'use client'

import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AlertCircle, Edit3, Loader2 } from 'lucide-react'
import { useItemManagement, UpdateItemData } from '@/hooks/useItemManagement'
import { ItemAllNew } from '@prisma/client'

interface ItemEditDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  item: ItemAllNew
  types: string[]
}

export function ItemEditDialog({
  open,
  onClose,
  onSuccess,
  item,
  types
}: ItemEditDialogProps) {
  const { updateItem } = useItemManagement()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    mess: '',
    reason: ''
  })

  // 初始化表单数据
  useEffect(() => {
    if (open && item) {
      setFormData({
        name: item.name || '',
        type: item.type || '',
        mess: item.mess || '',
        reason: ''
      })
      setError(null)
    }
  }, [open, item])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // 验证表单
    if (!formData.name.trim()) {
      setError('道具名称不能为空')
      return
    }
    if (!formData.type.trim()) {
      setError('道具类型不能为空')
      return
    }
    if (!formData.mess.trim()) {
      setError('道具描述不能为空')
      return
    }
    if (!formData.reason.trim()) {
      setError('操作原因不能为空')
      return
    }

    // 检查是否有变更
    const hasChanges = (
      formData.name.trim() !== item.name ||
      formData.type.trim() !== item.type ||
      formData.mess.trim() !== item.mess
    )

    if (!hasChanges) {
      setError('请至少修改一个字段')
      return
    }

    setLoading(true)

    try {
      const updateData: UpdateItemData = {
        reason: formData.reason.trim(),
        idempotencyKey: `update_${item.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      }

      // 只包含变更的字段
      if (formData.name.trim() !== item.name) {
        updateData.name = formData.name.trim()
      }
      if (formData.type.trim() !== item.type) {
        updateData.type = formData.type.trim()
      }
      if (formData.mess.trim() !== item.mess) {
        updateData.mess = formData.mess.trim()
      }

      await updateItem(item.id, updateData)
      // updateItem成功时返回true，失败时会抛出异常，所以这里直接调用onSuccess
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新失败')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setError(null)
      onClose()
    }
  }

  const handleTypeSelect = (selectedType: string) => {
    setFormData(prev => ({ ...prev, type: selectedType }))
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Edit3 className="h-5 w-5" />
            <span>编辑道具</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 道具ID显示 */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">道具ID</span>
              <span className="font-mono text-sm font-medium">{item.id}</span>
            </div>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="flex items-center space-x-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* 道具名称 */}
          <div className="space-y-2">
            <Label htmlFor="edit-name">道具名称 *</Label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="输入道具名称"
              maxLength={255}
              disabled={loading}
              className="glass-input"
            />
          </div>

          {/* 道具类型 */}
          <div className="space-y-2">
            <Label htmlFor="edit-type">道具类型 *</Label>
            <div className="space-y-2">
              <Input
                id="edit-type"
                value={formData.type}
                onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}
                placeholder="输入或选择道具类型"
                maxLength={255}
                disabled={loading}
                className="glass-input"
              />
              {/* 快速选择已有类型 */}
              {types.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {types.slice(0, 6).map((type) => (
                    <Button
                      key={type}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleTypeSelect(type)}
                      disabled={loading}
                      className="text-xs glass-button"
                    >
                      {type}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 道具描述 */}
          <div className="space-y-2">
            <Label htmlFor="edit-mess">道具描述 *</Label>
            <Textarea
              id="edit-mess"
              value={formData.mess}
              onChange={(e) => setFormData(prev => ({ ...prev, mess: e.target.value }))}
              placeholder="输入道具描述信息"
              rows={3}
              maxLength={255}
              disabled={loading}
              className="glass-input resize-none"
            />
          </div>

          {/* 操作原因 */}
          <div className="space-y-2">
            <Label htmlFor="edit-reason">操作原因 *</Label>
            <Input
              id="edit-reason"
              value={formData.reason}
              onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
              placeholder="输入修改原因"
              maxLength={500}
              disabled={loading}
              className="glass-input"
            />
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
              className="glass-button"
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="glass-button"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  更新中...
                </>
              ) : (
                <>
                  <Edit3 className="h-4 w-4 mr-2" />
                  更新道具
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
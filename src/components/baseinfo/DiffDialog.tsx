'use client'

import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle, XCircle, ArrowRight } from 'lucide-react'
import {
  GENDER_LABELS,
  SECPWD_STATUS_LABELS,
  SPECL_EFFECT_LABELS
} from '@/lib/constants'
import { formatDateTime } from '@/lib/utils'

interface DiffItem {
  field: string
  fieldLabel: string
  oldValue: any
  newValue: any
  type: 'changed' | 'added' | 'removed'
}

interface DiffDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  diffs: DiffItem[]
  reason: string
  onConfirm: () => void
  onCancel: () => void
  loading?: boolean
}

const formatValue = (field: string, value: any): string => {
  if (value === null || value === undefined) return '-'

  switch (field) {
    case 'gender':
      return GENDER_LABELS[value as 0 | 1] || value.toString()
    case 'secPwdStatus':
      return SECPWD_STATUS_LABELS[value as 0 | 1 | 2] || value.toString()
    case 'speclEffect':
      return SPECL_EFFECT_LABELS[value as 0 | 1 | 2 | 3 | 4 | 5] || value.toString()
    case 'regTime':
      return formatDateTime(value)
    case 'money':
      return typeof value === 'number' ? value.toLocaleString() : value.toString()
    default:
      return value.toString()
  }
}

export function DiffDialog({
  open,
  onOpenChange,
  title,
  description,
  diffs,
  reason,
  onConfirm,
  onCancel,
  loading = false
}: DiffDialogProps) {
  const hasChanges = diffs.length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="glass" className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {hasChanges ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <XCircle className="w-5 h-5 text-yellow-500" />
            )}
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription>{description}</DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-4">
          {reason && (
            <Card variant="glass">
              <CardContent className="pt-4">
                <div className="font-medium text-sm text-muted-foreground mb-2">操作原因</div>
                <div className="glass-surface rounded p-3">
                  {reason}
                </div>
              </CardContent>
            </Card>
          )}

          {hasChanges ? (
            <Card variant="glass">
              <CardContent className="pt-4">
                <div className="font-medium text-sm text-muted-foreground mb-4">变更详情</div>
                <div className="space-y-3">
                  {diffs.map((diff, index) => (
                    <div key={index} className="glass-surface rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-medium">{diff.fieldLabel}</div>
                        <div className="flex items-center gap-2 text-xs">
                          {diff.type === 'changed' && (
                            <span className="px-2 py-1 rounded-full bg-blue-500/20 text-blue-400">
                              修改
                            </span>
                          )}
                          {diff.type === 'added' && (
                            <span className="px-2 py-1 rounded-full bg-green-500/20 text-green-400">
                              新增
                            </span>
                          )}
                          {diff.type === 'removed' && (
                            <span className="px-2 py-1 rounded-full bg-red-500/20 text-red-400">
                              删除
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        {diff.type !== 'added' && (
                          <div className="flex-1">
                            <div className="text-xs text-muted-foreground mb-1">原值</div>
                            <div className="glass-input p-2 text-sm bg-red-500/10 border-red-500/20">
                              {formatValue(diff.field, diff.oldValue)}
                            </div>
                          </div>
                        )}

                        {diff.type === 'changed' && (
                          <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        )}

                        {diff.type !== 'removed' && (
                          <div className="flex-1">
                            <div className="text-xs text-muted-foreground mb-1">新值</div>
                            <div className="glass-input p-2 text-sm bg-green-500/10 border-green-500/20">
                              {formatValue(diff.field, diff.newValue)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card variant="glass">
              <CardContent className="pt-4">
                <div className="text-center text-muted-foreground py-8">
                  没有检测到字段变更
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter>
          <Button variant="glass" onClick={onCancel} disabled={loading}>
            取消
          </Button>
          <Button
            onClick={onConfirm}
            disabled={loading || !hasChanges}
            className="min-w-[100px]"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                处理中...
              </div>
            ) : (
              '确认提交'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
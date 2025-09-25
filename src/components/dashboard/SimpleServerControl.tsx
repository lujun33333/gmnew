'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Server } from 'lucide-react'

export default function SimpleServerControl() {
  const [loading, setLoading] = useState<string | null>(null)
  const [message, setMessage] = useState<string>('')

  const handleAction = async (action: 'start' | 'stop' | 'restart') => {
    try {
      setLoading(action)
      setMessage('')

      const response = await fetch('/api/server/control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action })
      })

      const result = await response.json()

      if (result.success) {
        setMessage(`✅ ${action} - ${result.message}`)
      } else {
        setMessage(`❌ 操作失败: ${result.message || result.error}`)
      }
    } catch (error) {
      console.error('服务器操作失败:', error)
      setMessage(`❌ 操作失败: ${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setLoading(null)
    }
  }

  return (
    <Card variant="glass" className="glass-shine">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Server className="h-5 w-5 text-blue-500" />
          <span>服务器控制</span>
        </CardTitle>
        <CardDescription>
          游戏服务器启动、停止和重启控制
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => handleAction('start')}
            disabled={loading !== null}
            className="glass-button h-12 flex flex-col items-center justify-center space-y-1 rounded-lg hover:scale-105 transition-transform disabled:opacity-50"
          >
            <div className="text-green-500">
              {loading === 'start' ? '⏳' : '▶️'}
            </div>
            <span className="text-xs">启动</span>
          </button>
          <button
            onClick={() => handleAction('stop')}
            disabled={loading !== null}
            className="glass-button h-12 flex flex-col items-center justify-center space-y-1 rounded-lg hover:scale-105 transition-transform disabled:opacity-50"
          >
            <div className="text-red-500">
              {loading === 'stop' ? '⏳' : '⏹️'}
            </div>
            <span className="text-xs">停止</span>
          </button>
          <button
            onClick={() => handleAction('restart')}
            disabled={loading !== null}
            className="glass-button h-12 flex flex-col items-center justify-center space-y-1 rounded-lg hover:scale-105 transition-transform disabled:opacity-50"
          >
            <div className="text-blue-500">
              {loading === 'restart' ? '⏳' : '🔄'}
            </div>
            <span className="text-xs">重启</span>
          </button>
        </div>

        {message && (
          <div className="glass-surface p-3 rounded-lg text-sm">
            {message}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
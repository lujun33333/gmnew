'use client'

/**
 * 实时监控主组件
 * 集成SSE客户端，显示4个实时监控卡片
 */

import React, { useEffect, useState, useRef } from 'react'
import { SSEClient, createSSEClient } from '@/lib/utils/sse-client'
import { CpuMetricCard, MemoryMetricCard, NetworkMetricCard } from './ServerMetricCard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Activity,
  Wifi,
  WifiOff,
  AlertCircle,
  Users,
  RefreshCw,
  Signal,
  Clock
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ServerMetrics, ConnectionStatus } from '@/types/dashboard'

interface RealtimeMonitorProps {
  className?: string
}

interface MonitorState {
  metrics: ServerMetrics | null
  connectionStatus: ConnectionStatus | null
  lastUpdateTime: number | null
  isConnecting: boolean
}

export default function RealtimeMonitor({ className }: RealtimeMonitorProps) {
  const [state, setState] = useState<MonitorState>({
    metrics: null,
    connectionStatus: null,
    lastUpdateTime: null,
    isConnecting: true
  })

  const clientRef = useRef<SSEClient | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // 格式化时间
  const formatTime = (timestamp: number): string => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  // 计算数据新鲜度
  const getDataFreshness = (): string => {
    if (!state.lastUpdateTime) return '未知'

    const now = Date.now()
    const diff = now - state.lastUpdateTime

    if (diff < 2000) return '实时'
    if (diff < 10000) return `${Math.floor(diff / 1000)}秒前`
    if (diff < 60000) return `${Math.floor(diff / 1000)}秒前`
    return '数据过时'
  }

  // 获取连接状态
  const getConnectionStatusInfo = () => {
    if (state.isConnecting) {
      return {
        icon: RefreshCw,
        text: '连接中...',
        color: 'text-yellow-500',
        bgColor: 'bg-yellow-500/10'
      }
    }

    if (!state.connectionStatus) {
      return {
        icon: WifiOff,
        text: '未连接',
        color: 'text-red-500',
        bgColor: 'bg-red-500/10'
      }
    }

    switch (state.connectionStatus.status) {
      case 'connected':
        return {
          icon: Wifi,
          text: '已连接',
          color: 'text-green-500',
          bgColor: 'bg-green-500/10'
        }
      case 'connecting':
        return {
          icon: RefreshCw,
          text: '连接中...',
          color: 'text-yellow-500',
          bgColor: 'bg-yellow-500/10'
        }
      case 'reconnecting':
        return {
          icon: RefreshCw,
          text: '重连中...',
          color: 'text-orange-500',
          bgColor: 'bg-orange-500/10'
        }
      case 'disconnected':
      default:
        return {
          icon: WifiOff,
          text: state.connectionStatus.error || '连接断开',
          color: 'text-red-500',
          bgColor: 'bg-red-500/10'
        }
    }
  }

  // 获取指标状态
  const getMetricStatus = (metricType: 'cpu' | 'memory' | 'network'): 'normal' | 'warning' | 'danger' | 'loading' => {
    if (!state.metrics) return 'loading'

    switch (metricType) {
      case 'cpu':
        const cpu = state.metrics.cpu.usage
        return cpu > 90 ? 'danger' : cpu > 70 ? 'warning' : 'normal'

      case 'memory':
        const memory = state.metrics.memory.percentage
        return memory > 90 ? 'danger' : memory > 70 ? 'warning' : 'normal'

      case 'network':
        // 网络状态基于连接状态
        return state.connectionStatus?.status === 'connected' ? 'normal' : 'warning'

      default:
        return 'normal'
    }
  }

  // 初始化SSE连接
  useEffect(() => {
    console.log('初始化SSE连接...')

    const client = createSSEClient({
      url: '/api/dashboard/sse',
      reconnectInterval: 3000,
      maxReconnectAttempts: -1, // 无限重试
      onData: (metrics: ServerMetrics) => {
        console.log('收到数据:', metrics)
        setState(prev => ({
          ...prev,
          metrics,
          lastUpdateTime: Date.now(),
          isConnecting: false
        }))
      },
      onConnectionChange: (status: ConnectionStatus) => {
        console.log('连接状态变化:', status)
        setState(prev => ({
          ...prev,
          connectionStatus: status,
          isConnecting: status.status === 'connecting' || status.status === 'reconnecting'
        }))
      },
      onError: (error) => {
        console.error('SSE连接错误:', error)
      }
    })

    clientRef.current = client
    client.connect()

    // 清理函数
    return () => {
      console.log('清理SSE连接...')
      if (clientRef.current) {
        clientRef.current.destroy()
        clientRef.current = null
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
    }
  }, [])

  // 手动重连
  const handleManualReconnect = () => {
    if (clientRef.current) {
      setState(prev => ({ ...prev, isConnecting: true }))
      clientRef.current.connect()
    }
  }

  const statusInfo = getConnectionStatusInfo()
  const StatusIcon = statusInfo.icon

  return (
    <div className={cn("space-y-6", className)}>
      {/* 连接状态面板 */}
      <Card variant="glass" className="glass-shine">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={cn(
                "p-2 rounded-lg glass-surface",
                statusInfo.color,
                statusInfo.bgColor
              )}>
                <StatusIcon className={cn(
                  "h-5 w-5",
                  statusInfo.icon === RefreshCw && "animate-spin"
                )} />
              </div>
              <div>
                <CardTitle className="text-lg">实时监控</CardTitle>
                <CardDescription>
                  {statusInfo.text} · {getDataFreshness()}
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* 在线人数 */}
              {state.metrics && (
                <div className="flex items-center space-x-2 text-sm">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="font-mono">{state.metrics.online}</span>
                  <span className="text-muted-foreground">在线</span>
                </div>
              )}

              {/* 更新时间 */}
              {state.lastUpdateTime && (
                <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{formatTime(state.lastUpdateTime)}</span>
                </div>
              )}

              {/* 重连按钮 */}
              {state.connectionStatus?.status === 'disconnected' && (
                <button
                  onClick={handleManualReconnect}
                  className="glass-button px-3 py-1 rounded text-xs hover:scale-105 transition-transform"
                  disabled={state.isConnecting}
                >
                  重新连接
                </button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* 连接质量指示器 */}
          <div className="flex items-center space-x-4 text-xs">
            <div className="flex items-center space-x-2">
              <Signal className="h-3 w-3 text-muted-foreground" />
              <span className="text-muted-foreground">连接质量:</span>
              <span className={cn(
                "px-2 py-0.5 rounded glass-surface",
                statusInfo.color
              )}>
                {state.connectionStatus?.status === 'connected' ? '优秀' :
                 state.connectionStatus?.status === 'reconnecting' ? '不稳定' : '离线'}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <Activity className="h-3 w-3 text-muted-foreground" />
              <span className="text-muted-foreground">更新频率:</span>
              <span className="text-foreground">1秒</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 监控卡片网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* CPU使用率卡片 */}
        <CpuMetricCard
          usage={state.metrics?.cpu.usage ?? 0}
          cores={state.metrics?.cpu.cores ?? 0}
          temperature={state.metrics?.cpu.temperature}
          status={getMetricStatus('cpu')}
        />

        {/* 内存使用卡片 */}
        <MemoryMetricCard
          used={state.metrics?.memory.used ?? 0}
          total={state.metrics?.memory.total ?? 0}
          percentage={state.metrics?.memory.percentage ?? 0}
          status={getMetricStatus('memory')}
        />

        {/* 上传速度卡片 */}
        <NetworkMetricCard
          interface={state.metrics?.network.interface ?? ''}
          upload={state.metrics?.network.upload ?? 0}
          download={state.metrics?.network.download ?? 0}
          status={getMetricStatus('network')}
          type="upload"
        />

        {/* 下载速度卡片 */}
        <NetworkMetricCard
          interface={state.metrics?.network.interface ?? ''}
          upload={state.metrics?.network.upload ?? 0}
          download={state.metrics?.network.download ?? 0}
          status={getMetricStatus('network')}
          type="download"
        />
      </div>

      {/* 详细统计信息 */}
      {state.metrics && (
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>系统详情</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div className="glass-surface p-3 rounded-lg">
                <div className="text-muted-foreground mb-1">CPU核心数</div>
                <div className="font-mono text-lg">{state.metrics.cpu.cores}</div>
              </div>

              <div className="glass-surface p-3 rounded-lg">
                <div className="text-muted-foreground mb-1">内存总量</div>
                <div className="font-mono text-lg">
                  {(state.metrics.memory.total / (1024 * 1024 * 1024)).toFixed(1)} GB
                </div>
              </div>

              <div className="glass-surface p-3 rounded-lg">
                <div className="text-muted-foreground mb-1">网络接口</div>
                <div className="font-mono text-sm truncate">{state.metrics.network.interface}</div>
              </div>

              <div className="glass-surface p-3 rounded-lg">
                <div className="text-muted-foreground mb-1">数据时间戳</div>
                <div className="font-mono text-sm">{formatTime(state.metrics.timestamp)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 错误状态提示 */}
      {state.connectionStatus?.error && state.connectionStatus.status === 'disconnected' && (
        <Card variant="glass" className="border-red-500/20">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-red-500 mb-1">连接错误</h4>
                <p className="text-sm text-muted-foreground">
                  {state.connectionStatus.error}
                </p>
                <button
                  onClick={handleManualReconnect}
                  className="mt-2 text-xs glass-button px-2 py-1 rounded hover:scale-105 transition-transform"
                  disabled={state.isConnecting}
                >
                  尝试重连
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
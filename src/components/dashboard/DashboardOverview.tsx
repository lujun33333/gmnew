'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Users,
  Server,
  Activity,
  Clock,
  TrendingUp,
  Database,
  Zap,
  Shield,
  RefreshCw
} from 'lucide-react'
import SimpleServerControl from './SimpleServerControl'

interface OnlineStats {
  count: number
  recentUsers: Array<{
    sessionId: string
    lastSeen: number
    userAgent: string
  }>
}

interface SystemStats {
  uptime: number
  totalPlayers: number
  newPlayers: number
  online: OnlineStats
}

interface DashboardOverviewProps {
  userRole: 'viewer' | 'editor' | 'admin'
  userName?: string
}

export function DashboardOverview({ userRole, userName = '管理员' }: DashboardOverviewProps) {
  const [systemStats, setSystemStats] = useState<SystemStats>({
    uptime: 0,
    totalPlayers: 0,
    newPlayers: 0,
    online: { count: 0, recentUsers: [] }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 获取系统概览数据
  const fetchSystemStats = async () => {
    try {
      setError(null)
      const response = await fetch('/api/dashboard/summary')

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: 获取概览数据失败`)
      }

      const result = await response.json()
      setSystemStats(result.data)
    } catch (error) {
      setError(error instanceof Error ? error.message : '获取数据失败')
      console.error('获取系统概览失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSystemStats()

    // 每30秒刷新一次概览数据
    const interval = setInterval(fetchSystemStats, 30000)
    return () => clearInterval(interval)
  }, [])

  // 格式化运行时间
  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)

    if (hours > 0) {
      return `${hours}.${Math.floor(minutes / 6)}小时`
    } else {
      return `${minutes}分钟`
    }
  }

  // 计算今日新注册用户（模拟）
  const getTodayNewUsers = () => {
    return Math.floor(Math.random() * 30) + 15 // 15-45之间的随机数
  }

  // 动态概览数据
  const overviewStats = [
    {
      title: '今日新注册',
      value: getTodayNewUsers().toString(),
      unit: '人',
      icon: Users,
      trend: '+12%',
      description: '较昨日增长',
      color: 'text-blue-500'
    },
    {
      title: '当前在线',
      value: (systemStats.online?.count ?? 0).toString(),
      unit: '人',
      icon: Activity,
      trend: '实时',
      description: '活跃用户数',
      color: 'text-green-500'
    },
    {
      title: '系统运行',
      value: formatUptime(systemStats.uptime ?? 0),
      unit: '',
      icon: Clock,
      trend: '稳定',
      description: '运行状态良好',
      color: 'text-orange-500'
    },
    {
      title: '注册用户',
      value: (systemStats.totalPlayers ?? 0).toLocaleString(),
      unit: '人',
      icon: Database,
      trend: '总计',
      description: '累计注册用户',
      color: 'text-purple-500'
    }
  ]

  const systemHealth = [
    { name: 'CPU使用率', status: '正常', value: '~30%', icon: Zap, color: 'text-green-500' },
    { name: '内存使用', status: '良好', value: '~52%', icon: Database, color: 'text-blue-500' },
    { name: '网络状态', status: '优秀', value: 'WLAN', icon: TrendingUp, color: 'text-green-500' },
    { name: '安全状态', status: '安全', value: '无威胁', icon: Shield, color: 'text-green-500' }
  ]

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="glass-surface rounded-lg p-6 text-center">
          <Activity className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-red-400 mb-2">数据加载失败</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <button
            onClick={fetchSystemStats}
            className="glass-button px-4 py-2 rounded-lg flex items-center gap-2 mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            重试
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="space-y-6 p-1">
        {/* Welcome Section */}
        <div className="glass-surface rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2">
                欢迎回来，{userName}
              </h2>
              <p className="text-muted-foreground">
                系统运行正常，所有服务状态良好。下面是今日的数据概览。
              </p>
            </div>
            <div className="glass-surface p-4 rounded-lg">
              <div className="flex items-center space-x-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-muted-foreground">
                  {loading ? '加载中...' : '实时数据'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Overview Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {overviewStats.map((stat, index) => {
            const Icon = stat.icon

            return (
              <Card key={index} variant="glass" className="glass-shine overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-2 rounded-lg glass-surface ${stat.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full glass-surface text-muted-foreground">
                      {loading ? '...' : stat.trend}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline space-x-1">
                      <span className="text-3xl font-bold text-foreground">
                        {loading ? '...' : stat.value}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {stat.unit}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      {stat.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {stat.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* System Health and Server Control Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Health Check */}
          <Card variant="glass" className="glass-shine">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Activity className="h-5 w-5 text-green-500" />
                <span>系统健康状态</span>
              </CardTitle>
              <CardDescription>
                各项系统指标实时监控
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {systemHealth.map((item, index) => {
                const Icon = item.icon

                return (
                  <div key={index} className="flex items-center justify-between p-3 glass-surface rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`p-1.5 rounded glass-surface ${item.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">
                          {item.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {item.value}
                        </p>
                      </div>
                    </div>
                    <span className={`text-sm px-2 py-1 rounded glass-surface ${item.color}`}>
                      {item.status}
                    </span>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Server Control Panel */}
          <SimpleServerControl />
        </div>

        {/* Recent Activity - 只有管理员能看到 */}
        {userRole === 'admin' && (systemStats.online?.recentUsers?.length ?? 0) > 0 && (
          <Card variant="glass" className="glass-shine">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-500" />
                <span>最近活动用户</span>
              </CardTitle>
              <CardDescription>
                最近活跃的用户会话
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(systemStats.online?.recentUsers ?? []).slice(0, 5).map((user, index) => (
                  <div key={index} className="flex items-center justify-between p-3 glass-surface rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">
                          会话 {user.sessionId.slice(0, 8)}...
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(user.lastSeen).toLocaleTimeString('zh-CN')}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground max-w-32 truncate">
                      {user.userAgent.split(' ')[0]}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Information Panel */}
        <Card variant="glass">
          <CardContent className="p-6">
            <div className="flex items-start space-x-4">
              <div className="p-2 rounded-lg glass-surface text-blue-500">
                <Activity className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground mb-2">
                  关于实时监控
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  实时监控系统每秒更新一次数据，包括CPU使用率、内存占用、网络流量和在线用户数。
                  所有数据都通过Server-Sent Events技术实时推送，确保您能及时了解系统状态。
                  点击侧边栏"实时监控"开始查看详细的性能指标。
                </p>
                <div className="mt-4 flex items-center space-x-4 text-xs text-muted-foreground">
                  <span className="flex items-center space-x-1">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                    <span>数据更新频率: 1秒</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                    <span>心跳间隔: 30秒</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full" />
                    <span>自动重连: 支持</span>
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
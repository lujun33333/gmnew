/**
 * Dashboard Overview Page
 * 仪表盘概览页面 - 显示系统概览和统计数据
 */

import React from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Users,
  Server,
  Activity,
  Clock,
  TrendingUp,
  Database,
  Zap,
  Shield
} from 'lucide-react'
import SimpleServerControl from '@/components/dashboard/SimpleServerControl'

// 模拟概览数据 - 在实际应用中这些数据将从API获取
const overviewStats = [
  {
    title: '今日新注册',
    value: '27',
    unit: '人',
    icon: Users,
    trend: '+12%',
    description: '较昨日增长',
    color: 'text-blue-500'
  },
  {
    title: '当前在线',
    value: '0',
    unit: '人',
    icon: Activity,
    trend: '实时',
    description: '活跃用户数',
    color: 'text-green-500'
  },
  {
    title: '系统运行',
    value: '1.7',
    unit: '小时',
    icon: Clock,
    trend: '稳定',
    description: '运行状态良好',
    color: 'text-orange-500'
  },
  {
    title: '服务器负载',
    value: '2.49',
    unit: '',
    icon: Server,
    trend: '正常',
    description: '负载均衡良好',
    color: 'text-purple-500'
  }
]

const systemHealth = [
  { name: 'CPU使用率', status: '正常', value: '~30%', icon: Zap, color: 'text-green-500' },
  { name: '内存使用', status: '良好', value: '~52%', icon: Database, color: 'text-blue-500' },
  { name: '网络状态', status: '优秀', value: 'WLAN', icon: TrendingUp, color: 'text-green-500' },
  { name: '安全状态', status: '安全', value: '无威胁', icon: Shield, color: 'text-green-500' }
]

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2">
              欢迎回来，管理员
            </h2>
            <p className="text-muted-foreground">
              系统运行正常，所有服务状态良好。下面是今日的数据概览。
            </p>
          </div>
          <div className="glass-surface p-4 rounded-lg">
            <div className="flex items-center space-x-2 text-sm">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-muted-foreground">实时数据</span>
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
                    {stat.trend}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-3xl font-bold text-foreground">
                      {stat.value}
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

      {/* System Health Grid */}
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

        {/* Server Control Panel - 功能版 */}
        <SimpleServerControl />
      </div>

      {/* Quick Actions - separate section */}
      <div className="grid grid-cols-1 gap-6">
        {/* Quick Actions */}
        <Card variant="glass" className="glass-shine">
          <CardHeader>
            <CardTitle>快速操作</CardTitle>
            <CardDescription>
              常用监控功能和工具
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/dashboard/realtime" className="w-full flex items-center justify-between p-3 glass-button rounded-lg hover:scale-105 transition-transform">
              <div className="flex items-center space-x-3">
                <Activity className="h-5 w-5 text-primary" />
                <span className="font-medium">查看实时监控</span>
              </div>
              <span className="text-xs text-muted-foreground">→</span>
            </Link>

            <button className="w-full flex items-center justify-between p-3 glass-surface hover:glass-button rounded-lg transition-all">
              <div className="flex items-center space-x-3">
                <TrendingUp className="h-5 w-5 text-blue-500" />
                <span className="font-medium">网络测速</span>
              </div>
              <span className="text-xs text-muted-foreground">即将推出</span>
            </button>

            <button className="w-full flex items-center justify-between p-3 glass-surface hover:glass-button rounded-lg transition-all">
              <div className="flex items-center space-x-3">
                <Shield className="h-5 w-5 text-purple-500" />
                <span className="font-medium">安全监控</span>
              </div>
              <span className="text-xs text-muted-foreground">即将推出</span>
            </button>
          </CardContent>
        </Card>
      </div>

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
                点击上方"实时监控"开始查看详细的性能指标。
              </p>
              <div className="mt-4 flex items-center space-x-4 text-xs text-muted-foreground">
                <span className="flex items-center space-x-1">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  <span>数据更新频率: 1秒</span>
                </span>
                <span className="flex items-center space-x-1">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                  <span>心跳间隔: 5秒</span>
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
  )
}
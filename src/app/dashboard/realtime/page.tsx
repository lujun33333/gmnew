/**
 * 实时监控页面
 * 显示服务器实时性能监控数据
 */

import React from 'react'
import type { Metadata } from 'next'
import RealtimeMonitor from '@/components/dashboard/RealtimeMonitor'

export const metadata: Metadata = {
  title: '实时监控 · 仪表盘',
  description: 'GM服务器实时性能监控 - CPU、内存、网络流量实时监控',
  keywords: ['实时监控', 'CPU监控', '内存监控', '网络监控', '性能监控']
}

export default function RealtimeMonitoringPage() {
  return (
    <div className="space-y-6">
      {/* 页面头部 */}
      <div className="glass-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              实时监控
            </h1>
            <p className="text-muted-foreground leading-relaxed max-w-2xl">
              通过Server-Sent Events技术实现的服务器性能实时监控。
              数据每秒自动更新，包含CPU使用率、内存占用、网络流量和在线用户统计。
            </p>
          </div>

          <div className="flex flex-col items-end space-y-2">
            <div className="glass-surface px-4 py-2 rounded-lg">
              <div className="flex items-center space-x-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-muted-foreground">实时数据流</span>
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              自动重连 · 1秒更新
            </div>
          </div>
        </div>
      </div>

      {/* 实时监控组件 */}
      <RealtimeMonitor />

      {/* 监控说明 */}
      <div className="glass-card p-6">
        <h2 className="text-xl font-semibold text-foreground mb-4">监控说明</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-3">
            <h3 className="font-medium text-foreground">数据源</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li className="flex items-start space-x-2">
                <span className="text-blue-500 mt-1">•</span>
                <span><strong>CPU使用率:</strong> 基于系统负载，包含所有进程的CPU使用情况</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">•</span>
                <span><strong>内存使用:</strong> 物理内存使用情况，包含缓存和缓冲区</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-purple-500 mt-1">•</span>
                <span><strong>网络流量:</strong> 主网卡的实时上传/下载速度</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-orange-500 mt-1">•</span>
                <span><strong>在线人数:</strong> 基于心跳机制的活跃用户统计</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-medium text-foreground">状态说明</h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full" />
                <span className="text-muted-foreground"><strong>正常:</strong> 指标在安全范围内</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                <span className="text-muted-foreground"><strong>警告:</strong> 指标接近临界值</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-red-500 rounded-full" />
                <span className="text-muted-foreground"><strong>危险:</strong> 指标超出安全范围</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-border/30">
          <div className="flex flex-col md:flex-row md:items-center justify-between space-y-2 md:space-y-0 text-xs text-muted-foreground">
            <div className="flex items-center space-x-4">
              <span>更新频率: 1秒</span>
              <span>数据保留: 实时</span>
              <span>自动重连: 启用</span>
            </div>
            <div>
              技术实现: Server-Sent Events + systeminformation
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
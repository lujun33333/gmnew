'use client'

/**
 * 服务器指标卡片组件
 * 显示实时CPU、内存、网络等性能指标
 */

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { LucideIcon, Cpu, HardDrive, Upload, Download } from 'lucide-react'

interface ServerMetricCardProps {
  title: string
  description: string
  value: string | number
  unit?: string
  icon: LucideIcon
  trend?: {
    value: string
    type: 'up' | 'down' | 'neutral'
  }
  status: 'normal' | 'warning' | 'danger' | 'loading'
  className?: string
  children?: React.ReactNode
}

const statusColors = {
  normal: 'text-green-500 border-green-500/20 bg-green-500/10',
  warning: 'text-yellow-500 border-yellow-500/20 bg-yellow-500/10',
  danger: 'text-red-500 border-red-500/20 bg-red-500/10',
  loading: 'text-muted-foreground border-muted/20 bg-muted/10'
}

const trendColors = {
  up: 'text-green-500',
  down: 'text-red-500',
  neutral: 'text-muted-foreground'
}

export default function ServerMetricCard({
  title,
  description,
  value,
  unit = '',
  icon: Icon,
  trend,
  status,
  className,
  children
}: ServerMetricCardProps) {
  const isLoading = status === 'loading'

  return (
    <Card variant="glass" className={cn("glass-shine overflow-hidden", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          <div className={cn(
            "p-2 rounded-lg glass-surface",
            statusColors[status]
          )}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <CardDescription className="text-xs">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-0 space-y-4">
        {/* 主要数值显示 */}
        <div className="flex items-baseline space-x-1">
          {isLoading ? (
            <div className="flex items-center space-x-2">
              <div className="h-8 w-16 bg-muted/20 rounded animate-pulse" />
              <div className="h-4 w-8 bg-muted/20 rounded animate-pulse" />
            </div>
          ) : (
            <>
              <span className="text-2xl font-bold text-foreground">
                {typeof value === 'number' ? value.toFixed(1) : value}
              </span>
              {unit && (
                <span className="text-sm text-muted-foreground">
                  {unit}
                </span>
              )}
            </>
          )}
        </div>

        {/* 趋势指示器 */}
        {trend && !isLoading && (
          <div className={cn(
            "flex items-center space-x-1 text-xs",
            trendColors[trend.type]
          )}>
            <span className="font-medium">
              {trend.type === 'up' ? '↗' : trend.type === 'down' ? '↘' : '→'} {trend.value}
            </span>
          </div>
        )}

        {/* 状态指示器 */}
        <div className="flex items-center justify-between">
          <div className={cn(
            "flex items-center space-x-2 text-xs px-2 py-1 rounded-full glass-surface",
            statusColors[status]
          )}>
            <div className="w-1.5 h-1.5 rounded-full bg-current" />
            <span>
              {isLoading ? '连接中...' :
               status === 'normal' ? '正常' :
               status === 'warning' ? '警告' : '异常'}
            </span>
          </div>

          {!isLoading && (
            <div className="text-xs text-muted-foreground">
              实时更新
            </div>
          )}
        </div>

        {/* 自定义内容 */}
        {children && (
          <div className="pt-2 border-t border-border/30">
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * CPU指标卡片
 */
export function CpuMetricCard({
  usage,
  cores,
  temperature,
  status
}: {
  usage: number
  cores: number
  temperature?: number
  status: 'normal' | 'warning' | 'danger' | 'loading'
}) {
  return (
    <ServerMetricCard
      title="CPU使用率"
      description={`${cores} 核心处理器`}
      value={usage}
      unit="%"
      icon={Cpu}
      trend={{
        value: usage > 80 ? '高负载' : usage > 50 ? '中等' : '正常',
        type: usage > 80 ? 'up' : usage > 50 ? 'neutral' : 'down'
      }}
      status={status}
    >
      {temperature && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">温度</span>
          <span className={cn(
            "font-mono",
            temperature > 80 ? 'text-red-500' :
            temperature > 60 ? 'text-yellow-500' : 'text-green-500'
          )}>
            {temperature.toFixed(1)}°C
          </span>
        </div>
      )}
    </ServerMetricCard>
  )
}

/**
 * 内存指标卡片
 */
export function MemoryMetricCard({
  used,
  total,
  percentage,
  status
}: {
  used: number
  total: number
  percentage: number
  status: 'normal' | 'warning' | 'danger' | 'loading'
}) {
  const formatBytes = (bytes: number): string => {
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    if (bytes === 0) return '0 B'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <ServerMetricCard
      title="内存使用"
      description={`总计 ${formatBytes(total)}`}
      value={percentage}
      unit="%"
      icon={HardDrive}
      trend={{
        value: percentage > 90 ? '内存紧张' : percentage > 70 ? '适中' : '充足',
        type: percentage > 90 ? 'up' : percentage > 70 ? 'neutral' : 'down'
      }}
      status={status}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">已用</span>
          <span className="font-mono">{formatBytes(used)}</span>
        </div>
        <div className="w-full bg-muted/20 rounded-full h-1.5">
          <div
            className={cn(
              "h-1.5 rounded-full transition-all duration-500",
              percentage > 90 ? 'bg-red-500' :
              percentage > 70 ? 'bg-yellow-500' : 'bg-green-500'
            )}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </ServerMetricCard>
  )
}

/**
 * 网络指标卡片
 */
export function NetworkMetricCard({
  interface: networkInterface,
  upload,
  download,
  status,
  type = 'upload'
}: {
  interface: string
  upload: number
  download: number
  status: 'normal' | 'warning' | 'danger' | 'loading'
  type: 'upload' | 'download'
}) {
  const formatSpeed = (bytesPerSecond: number): string => {
    const speeds = ['B/s', 'KB/s', 'MB/s', 'GB/s']
    if (bytesPerSecond === 0) return '0 B/s'
    const i = Math.floor(Math.log(bytesPerSecond) / Math.log(1024))
    return Math.round(bytesPerSecond / Math.pow(1024, i) * 100) / 100 + ' ' + speeds[i]
  }

  const isUpload = type === 'upload'
  const speed = isUpload ? upload : download
  const icon = isUpload ? Upload : Download

  return (
    <ServerMetricCard
      title={isUpload ? '上传速度' : '下载速度'}
      description={`网卡: ${networkInterface}`}
      value={formatSpeed(speed)}
      icon={icon}
      trend={{
        value: speed > 1024 * 1024 ? '高流量' : speed > 1024 * 100 ? '中等' : '正常',
        type: speed > 1024 * 1024 ? 'up' : 'neutral'
      }}
      status={status}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          {isUpload ? '下载' : '上传'}
        </span>
        <span className="font-mono">
          {formatSpeed(isUpload ? download : upload)}
        </span>
      </div>
    </ServerMetricCard>
  )
}
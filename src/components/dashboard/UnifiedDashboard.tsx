'use client'

import React, { useState, useEffect } from 'react'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { PlayerManagement } from './PlayerManagement'
import { DashboardOverview } from './DashboardOverview'
import { RealtimeMonitoring } from './RealtimeMonitoring'
import { InventoryManagement } from './InventoryManagement'
import {
  Settings,
  FileText,
  Wrench,
  Construction,
  Shield,
  Book
} from 'lucide-react'

interface User {
  id: string
  username: string
  role: 'viewer' | 'editor' | 'admin'
  uin?: string
}

interface UnifiedDashboardProps {
  user: User
  onLogout: () => void
}

// 临时占位组件
const PlaceholderContent = ({ title, icon: Icon, description }: {
  title: string
  icon: React.ElementType
  description: string
}) => (
  <div className="h-full flex items-center justify-center">
    <div className="text-center glass-surface rounded-lg p-8">
      <Icon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
      <h3 className="text-xl font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-muted-foreground max-w-md">{description}</p>
      <div className="mt-4 glass-surface rounded-lg p-3">
        <span className="text-sm text-blue-400">功能开发中...</span>
      </div>
    </div>
  </div>
)

export function UnifiedDashboard({ user, onLogout }: UnifiedDashboardProps) {
  const [activeView, setActiveView] = useState('overview')

  // 渲染当前激活的内容组件
  const renderContent = () => {
    switch (activeView) {
      case 'overview':
        return (
          <DashboardOverview
            userRole={user.role}
            userName={user.username}
          />
        )

      case 'players':
        return (
          <PlayerManagement
            userRole={user.role}
            onView={(record) => {
              console.log('查看玩家记录:', record)
            }}
            onEdit={(record) => {
              console.log('编辑玩家记录:', record)
            }}
            onDelete={(record) => {
              console.log('删除玩家记录:', record)
            }}
            onCreate={() => {
              console.log('创建新玩家记录')
            }}
          />
        )

      case 'realtime':
        return <RealtimeMonitoring />

      case 'inventory':
        return <InventoryManagement userRole={user.role} />

      case 'settings':
        return (
          <PlaceholderContent
            title="系统设置"
            icon={Settings}
            description="系统配置和参数管理。包含服务器设置、用户权限配置、系统参数调整等功能。"
          />
        )

      case 'audit':
        return (
          <PlaceholderContent
            title="操作日志"
            icon={FileText}
            description="审计记录和操作历史查询。追踪用户操作、系统变更、数据修改等安全审计信息。"
          />
        )

      case 'tools':
        return (
          <PlaceholderContent
            title="工具箱"
            icon={Wrench}
            description="实用工具和辅助功能集合。包含数据导入导出、系统维护工具、开发调试工具等。"
          />
        )

      default:
        return (
          <div className="h-full flex items-center justify-center">
            <div className="text-center glass-surface rounded-lg p-8">
              <Construction className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">页面未找到</h3>
              <p className="text-muted-foreground">请选择左侧导航菜单中的功能模块。</p>
            </div>
          </div>
        )
    }
  }

  return (
    <DashboardLayout
      user={user}
      activeView={activeView}
      onViewChange={setActiveView}
      onLogout={onLogout}
    >
      {renderContent()}
    </DashboardLayout>
  )
}
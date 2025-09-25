'use client'

import React from 'react'
import { cn } from '@/lib/utils'
import {
  BarChart3,
  Users,
  Package,
  Activity,
  Settings,
  FileText,
  Wrench,
  ChevronLeft,
  ChevronRight,
  Menu,
  X
} from 'lucide-react'

export interface NavigationItem {
  id: string
  name: string
  icon: React.ElementType
  description: string
  badge?: string | number
}

export const navigationItems: NavigationItem[] = [
  {
    id: 'overview',
    name: '仪表盘概览',
    icon: BarChart3,
    description: '系统状态和数据概览',
    badge: 'Live'
  },
  {
    id: 'players',
    name: '玩家管理',
    icon: Users,
    description: 'BaseInfo 数据管理',
  },
  {
    id: 'inventory',
    name: '背包管理',
    icon: Package,
    description: '道具背包数据管理',
  },
  {
    id: 'realtime',
    name: '实时监控',
    icon: Activity,
    description: 'CPU、内存、网络监控',
    badge: 'RT'
  },
  {
    id: 'settings',
    name: '系统设置',
    icon: Settings,
    description: '系统配置和参数',
  },
  {
    id: 'audit',
    name: '操作日志',
    icon: FileText,
    description: '审计记录和操作历史',
  },
  {
    id: 'tools',
    name: '工具箱',
    icon: Wrench,
    description: '实用工具和辅助功能',
  }
]

interface SidebarProps {
  activeItem: string
  onItemSelect: (itemId: string) => void
  isCollapsed: boolean
  onToggleCollapse: () => void
  isMobile: boolean
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({
  activeItem,
  onItemSelect,
  isCollapsed,
  onToggleCollapse,
  isMobile,
  isOpen,
  onClose
}: SidebarProps) {
  const handleItemClick = (itemId: string) => {
    onItemSelect(itemId)
    if (isMobile) {
      onClose()
    }
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className={cn(
        "flex items-center justify-between p-4 border-b border-white/10",
        isCollapsed && !isMobile && "px-2"
      )}>
        {!isCollapsed && (
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">GM</span>
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground">管理控制台</h1>
              <p className="text-xs text-muted-foreground">游戏管理系统</p>
            </div>
          </div>
        )}

        {isMobile ? (
          <button
            onClick={onClose}
            className="p-2 rounded-lg glass-button hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={onToggleCollapse}
            className="p-2 rounded-lg glass-button hover:bg-white/10 transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {navigationItems.map((item) => {
          const Icon = item.icon
          const isActive = activeItem === item.id

          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className={cn(
                "w-full flex items-center space-x-3 px-3 py-3 rounded-lg transition-all duration-200",
                "hover:glass-button hover:scale-105",
                isActive && "glass-surface border border-blue-500/30 shadow-lg shadow-blue-500/20",
                isCollapsed && !isMobile && "justify-center px-2"
              )}
            >
              <div className={cn(
                "flex-shrink-0 p-2 rounded-md",
                isActive ? "bg-blue-500/20 text-blue-400" : "text-muted-foreground"
              )}>
                <Icon className="w-5 h-5" />
              </div>

              {!isCollapsed && (
                <>
                  <div className="flex-1 text-left">
                    <div className={cn(
                      "font-medium text-sm",
                      isActive ? "text-foreground" : "text-muted-foreground"
                    )}>
                      {item.name}
                    </div>
                    <div className="text-xs text-muted-foreground/70 mt-0.5">
                      {item.description}
                    </div>
                  </div>

                  {item.badge && (
                    <div className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-medium",
                      isActive
                        ? "bg-blue-500/20 text-blue-400"
                        : "bg-white/10 text-muted-foreground"
                    )}>
                      {item.badge}
                    </div>
                  )}
                </>
              )}
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      {!isCollapsed && (
        <div className="p-4 border-t border-white/10">
          <div className="glass-surface rounded-lg p-3">
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>系统运行正常</span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground/70">
              实时数据已连接
            </div>
          </div>
        </div>
      )}
    </div>
  )

  if (isMobile) {
    return (
      <>
        {/* Mobile Backdrop */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
            onClick={onClose}
          />
        )}

        {/* Mobile Sidebar */}
        <div className={cn(
          "fixed left-0 top-0 h-full w-80 glass-card border-r border-white/20 z-50 lg:hidden transition-transform duration-300",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          {sidebarContent}
        </div>
      </>
    )
  }

  // Desktop Sidebar
  return (
    <div className={cn(
      "h-full glass-card border-r border-white/20 transition-all duration-300",
      isCollapsed ? "w-20" : "w-80"
    )}>
      {sidebarContent}
    </div>
  )
}
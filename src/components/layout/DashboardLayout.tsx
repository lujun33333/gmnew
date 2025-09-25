'use client'

import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import Sidebar from './Sidebar'
import { ThemeToggle } from './ThemeToggle'
import {
  Menu,
  User,
  LogOut,
  Bell,
  Search,
  Maximize2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface User {
  id: string
  username: string
  role: 'viewer' | 'editor' | 'admin'
  uin?: string
}

interface DashboardLayoutProps {
  user: User
  activeView: string
  onViewChange: (view: string) => void
  onLogout: () => void
  children: React.ReactNode
}

export default function DashboardLayout({
  user,
  activeView,
  onViewChange,
  onLogout,
  children
}: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // 响应式检测
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      if (!mobile) {
        setMobileSidebarOpen(false)
      }
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // 全屏切换
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  // 用户角色显示
  const getRoleDisplay = (role: string) => {
    switch (role) {
      case 'admin': return '管理员'
      case 'editor': return '编辑者'
      case 'viewer': return '查看者'
      default: return role
    }
  }

  // 获取用户头像
  const getUserAvatar = (username: string) => {
    return username?.charAt(0)?.toUpperCase() || 'U'
  }

  return (
    <div className="h-screen liquid-gradient relative overflow-hidden">
      {/* 浮动装饰元素 */}
      <div className="floating-orbs" />

      <div className="flex h-full relative">
        {/* 侧边栏 */}
        <Sidebar
          activeItem={activeView}
          onItemSelect={onViewChange}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          isMobile={isMobile}
          isOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
        />

        {/* 主内容区域 */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* 顶部导航栏 */}
          <header className="h-16 glass-card border-b border-white/20 flex items-center justify-between px-6 z-10">
            {/* 左侧 */}
            <div className="flex items-center space-x-4">
              {isMobile && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMobileSidebarOpen(true)}
                  className="glass-button"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              )}

              {/* 搜索框 */}
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="搜索功能、数据..."
                  className="pl-10 w-64 glass-input"
                />
              </div>
            </div>

            {/* 右侧 */}
            <div className="flex items-center space-x-4">
              {/* 全屏切换 */}
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleFullscreen}
                className="glass-button hidden lg:flex"
              >
                <Maximize2 className="w-4 h-4" />
              </Button>

              {/* 通知 */}
              <Button
                variant="ghost"
                size="sm"
                className="glass-button relative"
              >
                <Bell className="w-4 h-4" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              </Button>

              {/* 主题切换 */}
              <ThemeToggle />

              {/* 用户菜单 */}
              <div className="flex items-center space-x-3 pl-4 border-l border-white/20">
                {/* 用户头像 */}
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
                  {getUserAvatar(user.username)}
                </div>

                {/* 用户信息 */}
                <div className="hidden md:block text-right">
                  <div className="font-medium text-sm text-foreground">
                    {user.username}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {getRoleDisplay(user.role)}
                    {user.uin && ` • UIN: ${user.uin}`}
                  </div>
                </div>

                {/* 登出按钮 */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  className="glass-button text-red-400 hover:text-red-300 hover:bg-red-500/10"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </header>

          {/* 主内容区 */}
          <main className="flex-1 overflow-hidden">
            <div className="h-full overflow-y-auto">
              <div className="p-6">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* 状态指示器 */}
      <div className="fixed bottom-6 right-6 z-50">
        <div className="glass-card p-3 rounded-full shadow-lg">
          <div className="flex items-center space-x-2 text-xs">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-muted-foreground hidden sm:inline">
              系统运行正常
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
/**
 * Dashboard Layout
 * 仪表盘页面的共享布局，包含导航和背景装饰
 */

import React from 'react'
import type { Metadata } from 'next'
import DashboardNav from '@/components/dashboard/DashboardNav'

export const metadata: Metadata = {
  title: '仪表盘 · 服务器监控',
  description: 'GM管理员实时监控仪表盘 - CPU、内存、网络、在线人数监控',
  keywords: ['仪表盘', '监控', 'CPU', '内存', '网络', '在线人数']
}

interface DashboardLayoutProps {
  children: React.ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <>
      {/* Floating background orbs */}
      <div className="floating-orbs" />

      {/* Main dashboard container */}
      <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20 liquid-gradient">
        <div className="container mx-auto px-4 py-6">
          {/* Navigation */}
          <DashboardNav />

          {/* Page Content */}
          <main className="space-y-6">
            {children}
          </main>

          {/* Footer */}
          <footer className="mt-12 pt-6 border-t border-border/50">
            <div className="glass-surface p-4 rounded-lg">
              <div className="flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0">
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <span>GM 服务器监控系统</span>
                  <span className="hidden md:inline">·</span>
                  <span className="hidden md:inline">实时数据更新</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span>系统运行正常</span>
                  </div>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </>
  )
}
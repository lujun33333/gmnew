'use client'

/**
 * 仪表盘导航组件
 * 支持概览和实时监控页面的导航切换
 */

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  BarChart3,
  Activity,
  Menu,
  X,
  ChevronRight
} from 'lucide-react'

interface NavItem {
  id: string
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  description: string
}

const navItems: NavItem[] = [
  {
    id: 'home',
    title: '主页',
    href: '/',
    icon: BarChart3,
    description: '服务器监控主页'
  }
]

export default function DashboardNav() {
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }

  const isActiveRoute = (href: string): boolean => {
    if (href === '/') {
      return pathname === '/'
    }
    return pathname.startsWith(href)
  }

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden md:block mb-6">
        <div className="glass-card p-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-foreground">仪表盘</h1>
            <div className="text-sm text-muted-foreground">
              服务器监控中心
            </div>
          </div>

          <div className="flex space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = isActiveRoute(item.href)

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200",
                    "hover:scale-105",
                    isActive
                      ? "glass-button bg-primary/20 text-primary border-primary/30 shadow-lg"
                      : "glass-surface hover:glass-button text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <div className="flex flex-col">
                    <span className="font-medium">{item.title}</span>
                    <span className="text-xs opacity-75">{item.description}</span>
                  </div>
                  {isActive && (
                    <ChevronRight className="h-4 w-4 ml-auto" />
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <nav className="md:hidden mb-6">
        {/* Mobile Header */}
        <div className="glass-card p-4 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-foreground">仪表盘</h1>
              <p className="text-sm text-muted-foreground">服务器监控中心</p>
            </div>
            <button
              onClick={toggleMobileMenu}
              className="glass-button p-2 rounded-lg"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm">
            <div className="fixed inset-x-4 top-4 max-w-sm mx-auto">
              <div className="glass-card p-4 space-y-2">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-lg font-semibold">导航菜单</span>
                  <button
                    onClick={closeMobileMenu}
                    className="glass-button p-2 rounded-lg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {navItems.map((item) => {
                  const Icon = item.icon
                  const isActive = isActiveRoute(item.href)

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={closeMobileMenu}
                      className={cn(
                        "flex items-center space-x-3 p-3 rounded-lg transition-all duration-200 w-full",
                        isActive
                          ? "glass-button bg-primary/20 text-primary border-primary/30"
                          : "glass-surface hover:glass-button text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      <div className="flex flex-col flex-1">
                        <span className="font-medium">{item.title}</span>
                        <span className="text-xs opacity-75">{item.description}</span>
                      </div>
                      {isActive && (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Active Route Indicator */}
        <div className="glass-surface p-3 rounded-lg">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = isActiveRoute(item.href)

            if (!isActive) return null

            return (
              <div key={item.id} className="flex items-center space-x-3">
                <Icon className="h-5 w-5 text-primary" />
                <div>
                  <span className="font-medium text-primary">{item.title}</span>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </nav>
    </>
  )
}
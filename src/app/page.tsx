'use client'

import { useState, useEffect } from 'react'
import { UnifiedDashboard } from '@/components/dashboard/UnifiedDashboard'
import { LoginPage } from '@/components/auth/LoginPage'
import { RefreshCw } from 'lucide-react'

interface User {
  id: string
  username: string
  role: 'viewer' | 'editor' | 'admin'
  uin?: string
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      setLoading(true)
      setAuthError(null)

      const response = await fetch('/api/auth/profile')
      if (response.ok) {
        const result = await response.json()
        setUser(result.data.user)
      } else if (response.status === 401) {
        // 未登录，正常情况
        setUser(null)
      } else {
        throw new Error(`HTTP ${response.status}: 身份验证失败`)
      }
    } catch (error) {
      console.error('检查登录状态失败:', error)
      setAuthError(error instanceof Error ? error.message : '身份验证失败')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = (loggedInUser: User) => {
    console.log('用户登录成功:', loggedInUser)
    setUser(loggedInUser)
    setAuthError(null)
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/login', { method: 'DELETE' })
      setUser(null)
      setAuthError(null)
      console.log('用户已登出')
    } catch (error) {
      console.error('登出失败:', error)
      // 即使登出API失败，也清除本地状态
      setUser(null)
    }
  }

  const handleLoginError = (error: string) => {
    console.error('登录错误:', error)
    setAuthError(error)
  }

  // 加载状态
  if (loading) {
    return (
      <div className="h-screen liquid-gradient flex items-center justify-center overflow-hidden">
        <div className="floating-orbs" />
        <div className="glass-surface rounded-lg p-8 relative z-10">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
            <span className="text-foreground">初始化系统...</span>
          </div>
          {authError && (
            <div className="mt-4 text-center">
              <p className="text-red-400 text-sm mb-2">{authError}</p>
              <button
                onClick={checkAuth}
                className="glass-button px-4 py-2 rounded-lg text-xs hover:scale-105 transition-transform"
              >
                重试
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // 未登录状态 - 显示登录页面
  if (!user) {
    return (
      <LoginPage
        onLogin={handleLogin}
        onError={handleLoginError}
      />
    )
  }

  // 已登录状态 - 显示统一控制台
  return (
    <UnifiedDashboard
      user={user}
      onLogout={handleLogout}
    />
  )
}
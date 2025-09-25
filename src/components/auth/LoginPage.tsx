'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LogIn, User, Lock, AlertCircle } from 'lucide-react'

interface LoginForm {
  username: string
  password: string
}

interface User {
  id: string
  username: string
  role: 'viewer' | 'editor' | 'admin'
  uin?: string
}

interface LoginPageProps {
  onLogin: (user: User) => void
  onError?: (error: string) => void
}

export function LoginPage({ onLogin, onError }: LoginPageProps) {
  const [loginForm, setLoginForm] = useState<LoginForm>({ username: '', password: '' })
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginLoading(true)
    setLoginError(null)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      })

      const result = await response.json()

      if (response.ok) {
        setLoginForm({ username: '', password: '' })
        onLogin(result.data.user)
      } else {
        const errorMsg = result.message || '登录失败'
        setLoginError(errorMsg)
        onError?.(errorMsg)
      }
    } catch (error) {
      const errorMsg = '网络错误，请重试'
      setLoginError(errorMsg)
      onError?.(errorMsg)
    } finally {
      setLoginLoading(false)
    }
  }

  return (
    <div className="h-screen liquid-gradient flex items-center justify-center p-4 overflow-hidden">
      {/* 浮动装饰元素 */}
      <div className="floating-orbs" />

      <div className="w-full max-w-md relative z-10">
        {/* Logo和标题 */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">GM</span>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">管理控制台</h1>
          <p className="text-muted-foreground">游戏管理系统</p>
        </div>

        {/* 登录表单 */}
        <Card variant="glass" className="glass-shine shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <LogIn className="w-5 h-5" />
              用户登录
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 用户名输入 */}
              <div className="space-y-2">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    variant="glass"
                    placeholder="用户名"
                    value={loginForm.username}
                    onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                    className="pl-10"
                    required
                    disabled={loginLoading}
                  />
                </div>
              </div>

              {/* 密码输入 */}
              <div className="space-y-2">
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    variant="glass"
                    type="password"
                    placeholder="密码"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    className="pl-10"
                    required
                    disabled={loginLoading}
                  />
                </div>
              </div>

              {/* 错误提示 */}
              {loginError && (
                <div className="glass-surface border border-red-500/20 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <p className="text-red-400 text-sm">{loginError}</p>
                  </div>
                </div>
              )}

              {/* 登录按钮 */}
              <Button
                type="submit"
                variant="glass"
                className="w-full h-12 text-base"
                disabled={loginLoading}
              >
                {loginLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    登录中...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <LogIn className="w-4 h-4" />
                    登录
                  </div>
                )}
              </Button>
            </form>

            {/* 测试账号信息 */}
            <div className="mt-8 glass-surface rounded-lg p-4">
              <p className="text-sm text-muted-foreground text-center mb-3">测试账号</p>
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between items-center">
                  <span>管理员:</span>
                  <code className="glass-surface px-2 py-1 rounded text-foreground">admin / password</code>
                </div>
                <div className="flex justify-between items-center">
                  <span>编辑者:</span>
                  <code className="glass-surface px-2 py-1 rounded text-foreground">editor / password</code>
                </div>
                <div className="flex justify-between items-center">
                  <span>查看者:</span>
                  <code className="glass-surface px-2 py-1 rounded text-foreground">viewer / password</code>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 底部信息 */}
        <div className="text-center mt-8 text-xs text-muted-foreground">
          <div className="flex items-center justify-center gap-4">
            <span>基于 Next.js 14</span>
            <span>•</span>
            <span>Liquid Glass UI</span>
            <span>•</span>
            <span>TypeScript</span>
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span>系统运行正常</span>
          </div>
        </div>
      </div>
    </div>
  )
}
'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ThemeToggle } from '@/components/layout/ThemeToggle'

export default function DemoPage() {
  return (
    <div className="min-h-screen liquid-gradient relative">
      <div className="floating-orbs" />

      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/10 dark:bg-black/10 border-b border-white/20 dark:border-white/10 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            GM BaseInfo 演示
          </h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-6">
        {/* 登录成功卡片 */}
        <Card variant="glass" className="glass-shine">
          <CardHeader>
            <CardTitle>✅ 登录功能已正常工作</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              测试账号登录已成功，身份验证系统运行正常。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="glass-surface p-4 rounded-lg">
                <h3 className="font-semibold">管理员</h3>
                <p className="text-sm text-muted-foreground">admin / password</p>
                <p className="text-xs">完全权限访问</p>
              </div>
              <div className="glass-surface p-4 rounded-lg">
                <h3 className="font-semibold">编辑者</h3>
                <p className="text-sm text-muted-foreground">editor / password</p>
                <p className="text-xs">编辑权限</p>
              </div>
              <div className="glass-surface p-4 rounded-lg">
                <h3 className="font-semibold">查看者</h3>
                <p className="text-sm text-muted-foreground">viewer / password</p>
                <p className="text-xs">只读权限</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* UI演示卡片 */}
        <Card variant="glass" className="glass-shine">
          <CardHeader>
            <CardTitle>🎨 液体玻璃UI设计</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              界面采用先进的液体玻璃设计风格，具有以下特色：
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h3 className="font-semibold">按钮样式</h3>
                <div className="flex flex-wrap gap-2">
                  <Button variant="glass" size="sm">玻璃按钮</Button>
                  <Button variant="default" size="sm">默认按钮</Button>
                  <Button variant="outline" size="sm">边框按钮</Button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold">输入框样式</h3>
                <Input variant="glass" placeholder="玻璃风格输入框" />
                <Input variant="default" placeholder="默认风格输入框" />
              </div>
            </div>

            <div className="glass-surface p-4 rounded-lg">
              <h3 className="font-semibold mb-2">视觉特效</h3>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>✨ 背景渐变动画效果</li>
                <li>🌟 浮动光晕装饰</li>
                <li>💎 毛玻璃模糊效果</li>
                <li>🎭 明暗主题切换</li>
                <li>📱 响应式设计</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* 功能模拟卡片 */}
        <Card variant="glass" className="glass-shine">
          <CardHeader>
            <CardTitle>⚙️ BaseInfo功能演示</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              模拟的BaseInfo管理界面功能：
            </p>

            <div className="glass-surface p-4 rounded-lg">
              <h3 className="font-semibold mb-3">搜索控制</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <Input variant="glass" placeholder="搜索 UIN" />
                <Input variant="glass" placeholder="搜索昵称" />
                <Input variant="glass" placeholder="等级" type="number" />
                <div className="flex gap-2">
                  <Button variant="glass" size="sm">🔍 搜索</Button>
                  <Button variant="outline" size="sm">🔄 重置</Button>
                </div>
              </div>
            </div>

            <div className="glass-surface p-4 rounded-lg">
              <h3 className="font-semibold mb-3">模拟数据表格</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-white/10">
                    <tr>
                      <th className="text-left p-2">UIN</th>
                      <th className="text-left p-2">昵称</th>
                      <th className="text-left p-2">等级</th>
                      <th className="text-left p-2">性别</th>
                      <th className="text-left p-2">注册时间</th>
                      <th className="text-center p-2">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-white/5 hover:bg-white/5">
                      <td className="p-2 font-mono">123456789</td>
                      <td className="p-2">测试玩家001</td>
                      <td className="p-2">85</td>
                      <td className="p-2">女性</td>
                      <td className="p-2">2024-08-25 14:30:00</td>
                      <td className="p-2 text-center">
                        <Button variant="glass" size="sm">👁️</Button>
                        <Button variant="glass" size="sm">✏️</Button>
                      </td>
                    </tr>
                    <tr className="border-b border-white/5 hover:bg-white/5">
                      <td className="p-2 font-mono">987654321</td>
                      <td className="p-2">热爱舞蹈的玩家</td>
                      <td className="p-2">92</td>
                      <td className="p-2">男性</td>
                      <td className="p-2">2024-09-10 09:15:30</td>
                      <td className="p-2 text-center">
                        <Button variant="glass" size="sm">👁️</Button>
                        <Button variant="glass" size="sm">✏️</Button>
                      </td>
                    </tr>
                    <tr className="border-b border-white/5 hover:bg-white/5">
                      <td className="p-2 font-mono">456789123</td>
                      <td className="p-2">新手玩家</td>
                      <td className="p-2">12</td>
                      <td className="p-2">女性</td>
                      <td className="p-2">2024-09-20 16:45:00</td>
                      <td className="p-2 text-center">
                        <Button variant="glass" size="sm">👁️</Button>
                        <Button variant="glass" size="sm">✏️</Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-2">
              <Button variant="glass" size="sm">首页</Button>
              <Button variant="glass" size="sm">上一页</Button>
              <span className="glass-surface px-3 py-1 rounded">第 1 页</span>
              <Button variant="glass" size="sm">下一页</Button>
              <Button variant="glass" size="sm">末页</Button>
            </div>
          </CardContent>
        </Card>

        {/* 技术栈信息 */}
        <Card variant="glass" className="glass-shine">
          <CardHeader>
            <CardTitle>🛠️ 技术栈信息</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="glass-surface p-3 rounded">
                <div className="font-semibold">前端</div>
                <div className="text-muted-foreground">Next.js 14</div>
                <div className="text-muted-foreground">React 18</div>
                <div className="text-muted-foreground">TypeScript</div>
              </div>
              <div className="glass-surface p-3 rounded">
                <div className="font-semibold">UI框架</div>
                <div className="text-muted-foreground">Tailwind CSS</div>
                <div className="text-muted-foreground">Radix UI</div>
                <div className="text-muted-foreground">Lucide Icons</div>
              </div>
              <div className="glass-surface p-3 rounded">
                <div className="font-semibold">后端</div>
                <div className="text-muted-foreground">API Routes</div>
                <div className="text-muted-foreground">Prisma ORM</div>
                <div className="text-muted-foreground">MySQL</div>
              </div>
              <div className="glass-surface p-3 rounded">
                <div className="font-semibold">认证</div>
                <div className="text-muted-foreground">JWT Token</div>
                <div className="text-muted-foreground">BCrypt</div>
                <div className="text-muted-foreground">RBAC</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
import type { Metadata } from 'next'
import './globals.css'
import { ThemeToggle } from '@/components/layout/ThemeToggle'

export const metadata: Metadata = {
  title: 'GM 玩家资料管理',
  description: '游戏管理 - 玩家资料管理工具',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="font-sans overflow-hidden">
        {children}
      </body>
    </html>
  )
}
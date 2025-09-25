/**
 * Presence Heartbeat API
 * 在线状态心跳接口 - 维持用户会话状态
 *
 * 路径: /api/presence/heartbeat?sid=<uuid>
 * 方法: POST
 * 响应: JSON格式心跳确认
 */

import { NextRequest, NextResponse } from 'next/server'
import { presenceTrackerService } from '@/lib/services/presence-tracker'
import type { HeartbeatResponse, ApiResponse } from '@/types/dashboard'

// 获取客户端真实IP地址
function getClientIP(request: NextRequest): string {
  // 检查代理头
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  const remoteAddr = request.headers.get('x-vercel-forwarded-for')

  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  if (realIp) {
    return realIp
  }
  if (remoteAddr) {
    return remoteAddr
  }

  // 回退到连接信息（在边缘函数中可能不可用）
  return request.ip || '127.0.0.1'
}

export async function POST(request: NextRequest) {
  try {
    // 获取会话ID参数
    const url = new URL(request.url)
    const sessionId = url.searchParams.get('sid')

    if (!sessionId) {
      return NextResponse.json({
        code: 400,
        message: '缺少必要的会话标识符参数 (sid)'
      } as ApiResponse, { status: 400 })
    }

    // 获取请求信息
    const userAgent = request.headers.get('user-agent') || 'Unknown'
    const clientIP = getClientIP(request)

    // 解析可选的请求体
    let requestBody: any = {}
    try {
      const contentType = request.headers.get('content-type')
      if (contentType && contentType.includes('application/json')) {
        const bodyText = await request.text()
        if (bodyText.trim()) {
          requestBody = JSON.parse(bodyText)
        }
      }
    } catch (error) {
      // 忽略请求体解析错误，使用空对象
    }

    // 提取用户ID（如果在请求体中提供）
    const userId = requestBody.userId

    // 更新心跳
    try {
      const session = await presenceTrackerService.updateHeartbeat(
        sessionId,
        userAgent,
        clientIP,
        userId
      )

      // 构建响应数据
      const responseData: HeartbeatResponse = {
        sessionId: session.sessionId,
        lastHeartbeat: session.lastHeartbeat,
        isActive: session.isActive,
        onlineCount: presenceTrackerService.getOnlineCount()
      }

      return NextResponse.json({
        code: 0,
        message: '心跳更新成功',
        data: responseData
      } as ApiResponse<HeartbeatResponse>, { status: 200 })

    } catch (serviceError) {
      // 处理服务层错误（如无效UUID）
      return NextResponse.json({
        code: 400,
        message: serviceError instanceof Error ? serviceError.message : '会话更新失败'
      } as ApiResponse, { status: 400 })
    }

  } catch (error) {
    console.error('心跳接口处理错误:', error)

    return NextResponse.json({
      code: 500,
      message: '服务器内部错误'
    } as ApiResponse, { status: 500 })
  }
}

// 健康检查：获取在线状态统计
export async function GET(request: NextRequest) {
  try {
    const stats = presenceTrackerService.getStats()

    return NextResponse.json({
      code: 0,
      message: '获取成功',
      data: {
        onlineCount: stats.totalSessions,
        statistics: stats,
        timestamp: Date.now()
      }
    } as ApiResponse, { status: 200 })

  } catch (error) {
    console.error('获取在线统计失败:', error)

    return NextResponse.json({
      code: 500,
      message: '服务器内部错误'
    } as ApiResponse, { status: 500 })
  }
}

// 禁止其他HTTP方法
export async function PUT() {
  return NextResponse.json({
    code: 405,
    message: 'Method Not Allowed'
  } as ApiResponse, { status: 405 })
}

export async function DELETE() {
  return NextResponse.json({
    code: 405,
    message: 'Method Not Allowed'
  } as ApiResponse, { status: 405 })
}
/**
 * Dashboard Summary API
 * 仪表盘概览数据接口 - 提供汇总统计信息
 *
 * 路径: /api/dashboard/summary
 * 方法: GET
 * 响应: JSON格式概览数据
 */

import { NextRequest, NextResponse } from 'next/server'
import { presenceTrackerService } from '@/lib/services/presence-tracker'
import type { SummaryData, ApiResponse } from '@/types/dashboard'

// 应用启动时间（用于计算系统运行时间）
const APP_START_TIME = Date.now()

/**
 * 生成今日注册数的模拟数据
 * 在实际项目中，这应该从用户数据库查询
 */
function getMockTodayRegistrations(): number {
  // 基于日期生成可预测的模拟数据
  const today = new Date()
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()

  // 使用简单的伪随机算法生成1-50之间的数值
  const mockValue = Math.abs((seed * 9301 + 49297) % 233280) / 233280
  return Math.floor(mockValue * 50) + 1
}

/**
 * 生成其他模拟统计数据
 * 在实际项目中，这些数据应该从相应的数据库查询
 */
function getMockStatistics() {
  const today = new Date()
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()

  // 使用不同的种子生成不同的模拟数据
  const peakOnlineSeed = (seed * 7919 + 65537) % 233280
  const totalUsersSeed = (seed * 1223 + 6971) % 233280
  const systemLoadSeed = (seed * 8191 + 131071) % 233280

  return {
    peakOnline: Math.floor(Math.abs(peakOnlineSeed) / 233280 * 100) + 20, // 20-120人
    totalUsers: Math.floor(Math.abs(totalUsersSeed) / 233280 * 10000) + 1000, // 1000-11000人
    systemLoad: Math.round(Math.abs(systemLoadSeed) / 233280 * 8 * 100) / 100 // 0.00-8.00
  }
}

export async function GET(request: NextRequest) {
  const startTime = Date.now()

  try {
    // 获取当前在线人数
    const onlineCount = presenceTrackerService.getOnlineCount()

    // 获取系统运行时间（毫秒）
    const systemUptime = Math.floor(process.uptime() * 1000)

    // 获取今日注册数（模拟数据）
    const todayRegistrations = getMockTodayRegistrations()

    // 获取其他统计数据（模拟）
    const mockStats = getMockStatistics()

    // 构建响应数据
    const summaryData: SummaryData = {
      todayRegistrations,
      onlineCount,
      systemUptime,
      peakOnline: mockStats.peakOnline,
      totalUsers: mockStats.totalUsers,
      systemLoad: mockStats.systemLoad,
      lastUpdated: Date.now()
    }

    const processingTime = Date.now() - startTime

    return NextResponse.json({
      code: 0,
      message: '获取成功',
      data: summaryData
    } as ApiResponse<SummaryData>, {
      status: 200,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Processing-Time': processingTime.toString(),
        'X-Timestamp': Date.now().toString()
      }
    })

  } catch (error) {
    console.error('获取概览数据失败:', error)

    const processingTime = Date.now() - startTime

    return NextResponse.json({
      code: 500,
      message: '服务器内部错误'
    } as ApiResponse, {
      status: 500,
      headers: {
        'X-Processing-Time': processingTime.toString(),
        'X-Timestamp': Date.now().toString()
      }
    })
  }
}

// 提供API健康检查
export async function HEAD(request: NextRequest) {
  const startTime = Date.now()

  try {
    // 快速检查关键服务可用性
    const onlineCount = presenceTrackerService.getOnlineCount()
    const processingTime = Date.now() - startTime

    return new Response(null, {
      status: 200,
      headers: {
        'X-Service-Status': 'healthy',
        'X-Online-Count': onlineCount.toString(),
        'X-Processing-Time': processingTime.toString(),
        'X-Timestamp': Date.now().toString()
      }
    })

  } catch (error) {
    console.error('健康检查失败:', error)
    const processingTime = Date.now() - startTime

    return new Response(null, {
      status: 503,
      headers: {
        'X-Service-Status': 'unhealthy',
        'X-Processing-Time': processingTime.toString(),
        'X-Timestamp': Date.now().toString()
      }
    })
  }
}

// 禁止其他HTTP方法
export async function POST() {
  return NextResponse.json({
    code: 405,
    message: 'Method Not Allowed'
  } as ApiResponse, { status: 405 })
}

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
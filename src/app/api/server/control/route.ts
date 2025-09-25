import { NextRequest, NextResponse } from 'next/server'
import { getAgentApiUrl, fetchWithRetry, getAgentConfig } from '@/config/remote-agent'

// 获取服务器状态 - 调用远程代理
export async function GET() {
  try {
    console.log('获取远程服务器状态...')

    const statusUrl = getAgentApiUrl('server/control')
    const response = await fetchWithRetry(statusUrl, { method: 'GET' })

    if (!response.ok) {
      throw new Error(`远程代理响应错误: HTTP ${response.status}`)
    }

    const result = await response.json()

    if (!result.success) {
      throw new Error(result.error || '获取服务器状态失败')
    }

    console.log('远程服务器状态获取成功:', result.data.name, result.data.isRunning ? '运行中' : '已停止')

    return NextResponse.json({
      success: true,
      data: {
        ...result.data,
        mode: 'remote-proxy',
        agentHost: getAgentConfig().host
      }
    })

  } catch (error) {
    console.error('获取服务器状态API错误:', error)

    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '获取服务器状态失败',
      details: {
        mode: 'remote-proxy',
        agentHost: getAgentConfig().host,
        timestamp: new Date().toISOString()
      }
    }, { status: 500 })
  }
}

// 控制服务器 - 调用远程代理
export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json()

    if (!action || !['start', 'stop', 'restart'].includes(action)) {
      return NextResponse.json({
        success: false,
        error: '无效的操作类型，支持: start, stop, restart'
      }, { status: 400 })
    }

    console.log(`执行远程服务器操作: ${action}`)

    const controlUrl = getAgentApiUrl('server/control')
    const response = await fetchWithRetry(controlUrl, {
      method: 'POST',
      body: JSON.stringify({ action })
    })

    if (!response.ok) {
      throw new Error(`远程代理响应错误: HTTP ${response.status}`)
    }

    const result = await response.json()

    if (result.code !== 0) {
      throw new Error(result.message || '服务器操作失败')
    }

    console.log(`远程服务器操作完成: ${action} - ${result.message}`)

    return NextResponse.json({
      success: true,
      message: `${result.message} (远程执行)`,
      data: {
        action,
        mode: 'remote-proxy',
        agentHost: getAgentConfig().host,
        timestamp: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('服务器控制API错误:', error)

    // 根据错误类型提供更详细的信息
    let errorMessage = '服务器控制操作失败'
    let statusCode = 500

    if (error instanceof Error) {
      if (error.message.includes('fetch')) {
        errorMessage = '无法连接到远程代理服务器，请检查网络连接'
        statusCode = 503
      } else if (error.message.includes('timeout')) {
        errorMessage = '远程代理响应超时，服务器可能繁忙'
        statusCode = 504
      } else if (error.message.includes('HTTP 401')) {
        errorMessage = '远程代理认证失败，请检查API密钥'
        statusCode = 401
      } else if (error.message.includes('HTTP 404')) {
        errorMessage = '远程代理服务不可用'
        statusCode = 502
      } else {
        errorMessage = error.message
      }
    }

    return NextResponse.json({
      success: false,
      error: errorMessage,
      details: {
        mode: 'remote-proxy',
        agentHost: getAgentConfig().host,
        originalError: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      }
    }, { status: statusCode })
  }
}
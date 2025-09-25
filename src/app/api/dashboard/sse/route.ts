/**
 * Dashboard SSE (Server-Sent Events) API - 远程代理模式
 * 从远程游戏服务器代理获取并实时推送系统指标数据
 *
 * 路径: /api/dashboard/sse
 * 方法: GET
 * 响应: text/plain (SSE格式)
 */

import { NextRequest } from 'next/server'
import { getAgentApiUrl, getRequestOptions, getAgentConfig, fetchWithRetry } from '@/config/remote-agent'

// 存储所有活跃的SSE连接
const activeConnections = new Set<WritableStreamDefaultWriter>()

// 连接数限制
const MAX_CONNECTIONS = 50

// 代理SSE连接到远程代理服务
async function proxyRemoteSSE(writer: any, isActive: () => boolean) {
  const agentConfig = getAgentConfig()
  const sseUrl = getAgentApiUrl('sse')

  console.log(`连接到远程SSE: ${sseUrl}`)

  let remoteController: AbortController | null = null

  const connectToRemote = async () => {
    try {
      remoteController = new AbortController()
      const requestOptions = {
        ...getRequestOptions(agentConfig),
        signal: remoteController.signal
      }

      const response = await fetch(sseUrl, requestOptions)

      if (!response.ok) {
        throw new Error(`远程SSE连接失败: HTTP ${response.status}`)
      }

      if (!response.body) {
        throw new Error('远程SSE响应体为空')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      // 读取远程SSE数据并转发
      while (isActive() && !remoteController.signal.aborted) {
        const { done, value } = await reader.read()

        if (done) {
          console.log('远程SSE连接结束')
          break
        }

        const chunk = decoder.decode(value, { stream: true })

        // 转发数据到客户端
        try {
          writer.enqueue(new TextEncoder().encode(chunk))
        } catch (error) {
          console.error('转发SSE数据失败:', error)
          break
        }
      }

      reader.releaseLock()
    } catch (error) {
      console.error('远程SSE连接错误:', error)

      // 发送错误信息给客户端
      if (isActive()) {
        try {
          const errorMessage = `event: error\ndata: ${JSON.stringify({
            message: '远程代理连接失败',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: Date.now(),
            willRetry: true
          })}\n\n`
          writer.enqueue(new TextEncoder().encode(errorMessage))
        } catch (writeError) {
          console.error('发送错误信息失败:', writeError)
        }
      }

      // 如果仍然活跃，等待后重连
      if (isActive() && !remoteController?.signal.aborted) {
        console.log('5秒后重连远程SSE...')
        await new Promise(resolve => setTimeout(resolve, 5000))
        if (isActive()) {
          return await connectToRemote()
        }
      }
    }
  }

  return { connectToRemote, cleanup: () => remoteController?.abort() }
}

export async function GET(request: NextRequest) {
  // 检查连接数限制
  if (activeConnections.size >= MAX_CONNECTIONS) {
    return new Response('Too many connections', {
      status: 503,
      statusText: 'Service Unavailable'
    })
  }

  // 创建可读流
  const stream = new ReadableStream({
    start(controller) {
      const writer = controller
      let isActive = true
      let remoteProxy: any = null

      // 添加到活跃连接
      activeConnections.add(writer as any)

      // 状态检查函数
      const isConnectionActive = () => isActive

      // 发送数据到客户端
      const sendData = (type: string, data: any) => {
        if (!isActive) return

        try {
          const message = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`
          writer.enqueue(new TextEncoder().encode(message))
        } catch (error) {
          console.error('SSE发送数据失败:', error)
          cleanup()
        }
      }

      // 清理连接资源
      let cleanup = () => {
        isActive = false
        activeConnections.delete(writer as any)

        // 清理远程连接
        if (remoteProxy) {
          remoteProxy.cleanup()
          remoteProxy = null
        }

        try {
          writer.close()
        } catch (error) {
          console.error('SSE连接关闭失败:', error)
        }
      }

      // 发送初始连接确认
      sendData('connected', {
        message: '连接已建立 (远程代理模式)',
        timestamp: Date.now(),
        connectionId: Math.random().toString(36).substr(2, 9),
        agentHost: getAgentConfig().host
      })

      // 启动远程SSE代理连接
      const startRemoteProxy = async () => {
        try {
          remoteProxy = await proxyRemoteSSE(writer, isConnectionActive)
          await remoteProxy.connectToRemote()
        } catch (error) {
          console.error('启动远程SSE代理失败:', error)
          sendData('error', {
            message: '无法连接到远程代理服务器',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: Date.now(),
            agentHost: getAgentConfig().host
          })

          // 降级到错误模式：定期尝试重连
          const retryInterval = setInterval(async () => {
            if (!isActive) {
              clearInterval(retryInterval)
              return
            }

            try {
              console.log('尝试重连远程代理...')
              remoteProxy = await proxyRemoteSSE(writer, isConnectionActive)
              await remoteProxy.connectToRemote()
              clearInterval(retryInterval) // 成功连接后停止重试
              console.log('远程代理重连成功')
            } catch (retryError) {
              console.warn('远程代理重连失败:', retryError instanceof Error ? retryError.message : retryError)
            }
          }, 10000) // 每10秒重试一次

          // 清理时也要清理重试定时器
          const originalCleanup = cleanup
          cleanup = () => {
            clearInterval(retryInterval)
            originalCleanup()
          }
        }
      }

      // 启动远程代理
      startRemoteProxy()

      // 监听客户端断开连接
      request.signal?.addEventListener('abort', cleanup)

      // 保活心跳 (每30秒)
      const heartbeatInterval = setInterval(() => {
        if (!isActive) {
          clearInterval(heartbeatInterval)
          return
        }
        sendData('heartbeat', {
          timestamp: Date.now(),
          mode: 'remote-proxy',
          agentHost: getAgentConfig().host
        })
      }, 30000)

      // 清理时也要清理心跳定时器
      const originalCleanup = cleanup
      cleanup = () => {
        clearInterval(heartbeatInterval)
        originalCleanup()
      }
    },

    cancel() {
      // 连接被客户端取消时的清理逻辑
      console.log('SSE连接被客户端取消')
    }
  })

  // 返回SSE响应
  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Cache-Control'
    }
  })
}

// 健康检查：获取当前SSE连接状态
export async function HEAD() {
  const agentConfig = getAgentConfig()

  // 尝试检查远程代理状态
  let agentStatus = 'unknown'
  try {
    const healthUrl = getAgentApiUrl('health')
    const response = await fetchWithRetry(healthUrl, { method: 'GET' })
    agentStatus = response.ok ? 'connected' : 'error'
  } catch (error) {
    agentStatus = 'disconnected'
  }

  return new Response(null, {
    status: 200,
    headers: {
      'X-Active-Connections': activeConnections.size.toString(),
      'X-Max-Connections': MAX_CONNECTIONS.toString(),
      'X-Available-Slots': (MAX_CONNECTIONS - activeConnections.size).toString(),
      'X-Agent-Host': agentConfig.host,
      'X-Agent-Port': agentConfig.port.toString(),
      'X-Agent-Status': agentStatus,
      'X-Mode': 'remote-proxy'
    }
  })
}

// 禁止其他HTTP方法
export async function POST() {
  return new Response('Method Not Allowed', { status: 405 })
}

export async function PUT() {
  return new Response('Method Not Allowed', { status: 405 })
}

export async function DELETE() {
  return new Response('Method Not Allowed', { status: 405 })
}
/**
 * SSE客户端工具
 * 处理Server-Sent Events连接，包含自动重连逻辑
 */

import type { ServerMetrics, SSEData, ConnectionStatus } from '@/types/dashboard'

export interface SSEClientOptions {
  url: string
  reconnectInterval?: number
  maxReconnectAttempts?: number
  onData?: (data: ServerMetrics) => void
  onConnectionChange?: (status: ConnectionStatus) => void
  onError?: (error: Event) => void
}

export class SSEClient {
  private eventSource: EventSource | null = null
  private reconnectTimer: NodeJS.Timeout | null = null
  private reconnectAttempts = 0
  private isManuallyDisconnected = false

  private readonly options: Required<SSEClientOptions>

  constructor(options: SSEClientOptions) {
    this.options = {
      reconnectInterval: 3000, // 3秒重连间隔
      maxReconnectAttempts: -1, // -1表示无限重连
      onData: () => {},
      onConnectionChange: () => {},
      onError: () => {},
      ...options
    }
  }

  /**
   * 连接到SSE端点
   */
  connect(): void {
    if (this.eventSource) {
      this.disconnect()
    }

    this.isManuallyDisconnected = false
    this.updateConnectionStatus('connecting')

    try {
      this.eventSource = new EventSource(this.options.url)
      this.setupEventListeners()
    } catch (error) {
      console.error('创建EventSource失败:', error)
      this.updateConnectionStatus('disconnected', '连接创建失败')
      this.scheduleReconnect()
    }
  }

  /**
   * 手动断开连接
   */
  disconnect(): void {
    this.isManuallyDisconnected = true
    this.clearReconnectTimer()

    if (this.eventSource) {
      this.eventSource.close()
      this.eventSource = null
    }

    this.updateConnectionStatus('disconnected', '连接已断开')
  }

  /**
   * 获取当前连接状态
   */
  getConnectionState(): ReadyState {
    return this.eventSource?.readyState ?? EventSource.CLOSED
  }

  /**
   * 检查是否已连接
   */
  isConnected(): boolean {
    return this.eventSource?.readyState === EventSource.OPEN
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    if (!this.eventSource) return

    // 连接打开
    this.eventSource.onopen = () => {
      console.log('SSE连接已建立')
      this.reconnectAttempts = 0
      this.updateConnectionStatus('connected')
    }

    // 连接错误
    this.eventSource.onerror = (error) => {
      console.error('SSE连接错误:', error)
      this.options.onError(error)

      const state = this.eventSource?.readyState
      if (state === EventSource.CLOSED) {
        this.updateConnectionStatus('disconnected', 'SSE连接已关闭')
        if (!this.isManuallyDisconnected) {
          this.scheduleReconnect()
        }
      } else if (state === EventSource.CONNECTING) {
        this.updateConnectionStatus('reconnecting', '正在重连...')
      }
    }

    // 处理connected事件
    this.eventSource.addEventListener('connected', (event) => {
      const data = JSON.parse(event.data)
      console.log('SSE连接确认:', data)
    })

    // 处理metrics事件（主要数据）
    this.eventSource.addEventListener('metrics', (event) => {
      try {
        const metrics: ServerMetrics = JSON.parse(event.data)
        this.options.onData(metrics)
        this.updateConnectionStatus('connected', '数据更新正常')
      } catch (error) {
        console.error('解析metrics数据失败:', error)
      }
    })

    // 处理error事件
    this.eventSource.addEventListener('error', (event) => {
      try {
        const errorData = JSON.parse(event.data)
        console.error('服务器错误:', errorData)
        this.updateConnectionStatus('disconnected', `服务器错误: ${errorData.message}`)
      } catch (error) {
        console.error('解析error事件失败:', error)
      }
    })

    // 处理heartbeat事件
    this.eventSource.addEventListener('heartbeat', (event) => {
      try {
        const heartbeatData = JSON.parse(event.data)
        console.debug('心跳:', heartbeatData.timestamp)
      } catch (error) {
        console.error('解析heartbeat事件失败:', error)
      }
    })
  }

  /**
   * 更新连接状态
   */
  private updateConnectionStatus(
    status: ConnectionStatus['status'],
    error?: string
  ): void {
    const connectionStatus: ConnectionStatus = {
      status,
      lastUpdate: Date.now(),
      error
    }
    this.options.onConnectionChange(connectionStatus)
  }

  /**
   * 安排重连
   */
  private scheduleReconnect(): void {
    if (this.isManuallyDisconnected) return

    if (
      this.options.maxReconnectAttempts > 0 &&
      this.reconnectAttempts >= this.options.maxReconnectAttempts
    ) {
      console.error('重连次数已达上限')
      this.updateConnectionStatus('disconnected', '重连失败，已达最大尝试次数')
      return
    }

    this.clearReconnectTimer()

    // 指数退避重连间隔（最大30秒）
    const backoffInterval = Math.min(
      this.options.reconnectInterval * Math.pow(1.5, this.reconnectAttempts),
      30000
    )

    console.log(`${backoffInterval/1000}秒后尝试重连 (第${this.reconnectAttempts + 1}次)`)

    this.updateConnectionStatus('reconnecting',
      `${Math.ceil(backoffInterval/1000)}秒后重连...`
    )

    this.reconnectTimer = setTimeout(() => {
      this.reconnectAttempts++
      this.connect()
    }, backoffInterval)
  }

  /**
   * 清理重连定时器
   */
  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  /**
   * 销毁客户端
   */
  destroy(): void {
    this.disconnect()
    this.clearReconnectTimer()
  }
}

/**
 * 创建SSE客户端的便捷函数
 */
export function createSSEClient(options: SSEClientOptions): SSEClient {
  return new SSEClient(options)
}

/**
 * React Hook版本的SSE客户端
 */
export function useSSEClient(
  url: string,
  onData?: (data: ServerMetrics) => void,
  onConnectionChange?: (status: ConnectionStatus) => void
): {
  connect: () => void
  disconnect: () => void
  isConnected: boolean
  client: SSEClient | null
} {
  // 注意：这个Hook在实际使用时需要在React组件中实现
  // 这里只提供接口定义
  throw new Error('useSSEClient需要在React组件中实现')
}

export default SSEClient